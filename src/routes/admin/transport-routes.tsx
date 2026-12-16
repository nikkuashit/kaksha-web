/**
 * Admin Routes Management Page
 * Full CRUD interface for managing transport routes
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, Route as RouteIcon, Edit, Trash2, Search, X, Bus, User, MapPin, Map, List } from 'lucide-react'
import { transportService } from '../../services/api/transportApi'
import type { Route as TransportRoute, RouteListItem, RouteCreate, RouteType, VehicleListItem, DriverListItem } from '../../types/transport.types'
import { toast } from 'sonner'
import { MapView } from '../../components/shared/maps'
import type { MapMarker, MapPolyline } from '../../components/shared/maps'

export const Route = createFileRoute('/admin/transport-routes')({
  component: RoutesManager,
})

const ROUTE_TYPES: { value: RouteType; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'both', label: 'Both' },
]

function RoutesManager() {
  // State
  const [routes, setRoutes] = useState<RouteListItem[]>([])
  const [vehicles, setVehicles] = useState<VehicleListItem[]>([])
  const [drivers, setDrivers] = useState<DriverListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [routeDetails, setRouteDetails] = useState<TransportRoute[]>([])

  // Filters
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<RouteType | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedRoute, setSelectedRoute] = useState<RouteListItem | null>(null)
  const [detailedRoute, setDetailedRoute] = useState<TransportRoute | null>(null)

  // Form state
  const [formData, setFormData] = useState<RouteCreate>({
    name: '',
    code: '',
    description: '',
    route_type: 'both',
    vehicle: undefined,
    driver: undefined,
    helper: undefined,
    pickup_start_time: '',
    drop_start_time: '',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch reference data
  const fetchReferenceData = useCallback(async () => {
    try {
      const [vehiclesRes, driversRes] = await Promise.all([
        transportService.getVehicles({ is_active: true }),
        transportService.getDrivers({ is_active: true }),
      ])
      setVehicles(vehiclesRes.results || [])
      setDrivers(driversRes.results || [])
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
    }
  }, [])

  // Fetch routes
  const fetchRoutes = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { is_active?: boolean; route_type?: RouteType } = {}
      if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active'
      }
      if (typeFilter) {
        params.route_type = typeFilter
      }
      const data = await transportService.getRoutes(params)
      let routesArray = Array.isArray(data) ? data : (data.results || [])

      // Apply client-side search filter
      if (search) {
        const searchLower = search.toLowerCase()
        routesArray = routesArray.filter(route =>
          route.name.toLowerCase().includes(searchLower) ||
          route.code?.toLowerCase().includes(searchLower)
        )
      }

      setRoutes(routesArray)
    } catch (err) {
      console.error('Failed to fetch routes:', err)
      setError('Failed to load routes. Please try again.')
      setRoutes([])
    } finally {
      setIsLoading(false)
    }
  }, [search, typeFilter, statusFilter])

  // Fetch route details for map view
  const fetchRouteDetails = useCallback(async () => {
    if (routes.length === 0) return

    try {
      // Fetch details for routes that have stops
      const routesWithStops = routes.filter((r) => r.stop_count > 0)
      const detailsPromises = routesWithStops.map((r) => transportService.getRoute(r.id))
      const details = await Promise.all(detailsPromises)
      setRouteDetails(details)
    } catch (err) {
      console.error('Failed to fetch route details for map:', err)
    }
  }, [routes])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  useEffect(() => {
    fetchRoutes()
  }, [fetchRoutes])

  // Fetch route details when switching to map view
  useEffect(() => {
    if (viewMode === 'map') {
      fetchRouteDetails()
    }
  }, [viewMode, fetchRouteDetails])

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setTypeFilter('')
    setStatusFilter('all')
  }

  // Open create modal
  const openCreateModal = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      route_type: 'both',
      vehicle: undefined,
      driver: undefined,
      helper: undefined,
      pickup_start_time: '',
      drop_start_time: '',
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = async (route: RouteListItem) => {
    setSelectedRoute(route)
    try {
      const detailed = await transportService.getRoute(route.id)
      setDetailedRoute(detailed)
      setFormData({
        name: detailed.name,
        code: detailed.code || '',
        description: detailed.description || '',
        route_type: detailed.route_type,
        vehicle: detailed.vehicle || undefined,
        driver: detailed.driver || undefined,
        helper: detailed.helper || undefined,
        pickup_start_time: detailed.pickup_start_time || '',
        drop_start_time: detailed.drop_start_time || '',
        is_active: detailed.is_active,
      })
      setIsEditModalOpen(true)
    } catch (err) {
      console.error('Failed to fetch route details:', err)
      toast.error('Failed to load route details')
    }
  }

  // Create route
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload: RouteCreate = {
        ...formData,
        vehicle: formData.vehicle || undefined,
        driver: formData.driver || undefined,
        helper: formData.helper || undefined,
      }
      await transportService.createRoute(payload)
      toast.success('Route created successfully')
      setIsCreateModalOpen(false)
      fetchRoutes()
    } catch (err) {
      console.error('Failed to create route:', err)
      toast.error('Failed to create route')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update route
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRoute) return
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        vehicle: formData.vehicle || undefined,
        driver: formData.driver || undefined,
        helper: formData.helper || undefined,
      }
      await transportService.updateRoute(selectedRoute.id, payload)
      toast.success('Route updated successfully')
      setIsEditModalOpen(false)
      setSelectedRoute(null)
      setDetailedRoute(null)
      fetchRoutes()
    } catch (err) {
      console.error('Failed to update route:', err)
      toast.error('Failed to update route')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete route
  const handleDelete = async () => {
    if (!selectedRoute) return
    setIsSubmitting(true)
    try {
      await transportService.deleteRoute(selectedRoute.id)
      toast.success('Route deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedRoute(null)
      fetchRoutes()
    } catch (err) {
      console.error('Failed to delete route:', err)
      toast.error('Failed to delete route. It may have active trips or students assigned.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get drivers and helpers
  const driversList = drivers.filter(d => d.role === 'driver')
  const helpersList = drivers.filter(d => d.role === 'helper')

  // Stats
  const totalRoutes = routes.length
  const activeRoutes = routes.filter(r => r.is_active).length
  const morningRoutes = routes.filter(r => r.route_type === 'morning' || r.route_type === 'both').length
  const afternoonRoutes = routes.filter(r => r.route_type === 'afternoon' || r.route_type === 'both').length

  // Route colors for map
  const routeColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

  // Map polylines computed from route details
  const mapPolylines: MapPolyline[] = useMemo(() => {
    const polylines: MapPolyline[] = []

    routeDetails.forEach((route, index) => {
      // Get stops with valid coordinates sorted by sequence
      const stopsWithCoords = route.stops
        .filter((stop) => stop.bus_stop_latitude && stop.bus_stop_longitude)
        .sort((a, b) => a.sequence - b.sequence)

      if (stopsWithCoords.length < 2) return

      const positions: [number, number][] = stopsWithCoords.map((stop) => [
        stop.bus_stop_latitude!,
        stop.bus_stop_longitude!,
      ])

      polylines.push({
        id: route.id,
        positions,
        color: routeColors[index % routeColors.length],
        weight: 4,
        label: route.name,
      })
    })

    return polylines
  }, [routeDetails])

  // Map markers for all stops in routes
  const mapMarkers: MapMarker[] = useMemo(() => {
    const markers: MapMarker[] = []
    const seenStops = new Set<string>()

    routeDetails.forEach((route, routeIndex) => {
      route.stops.forEach((stop) => {
        if (!stop.bus_stop_latitude || !stop.bus_stop_longitude) return
        if (seenStops.has(stop.bus_stop)) return
        seenStops.add(stop.bus_stop)

        markers.push({
          id: stop.bus_stop,
          lat: stop.bus_stop_latitude,
          lng: stop.bus_stop_longitude,
          label: stop.bus_stop_name,
          color: 'blue',
          popup: (
            <div className="space-y-1">
              <p className="font-medium">{stop.bus_stop_name}</p>
              {stop.bus_stop_code && <p className="text-xs text-gray-500">Code: {stop.bus_stop_code}</p>}
              <p className="text-xs">Sequence: #{stop.sequence}</p>
              {stop.pickup_time && <p className="text-xs">Pickup: {stop.pickup_time}</p>}
              {stop.drop_time && <p className="text-xs">Drop: {stop.drop_time}</p>}
            </div>
          ),
        })
      })
    })

    return markers
  }, [routeDetails])

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Transport Routes</h1>
            <p className="text-muted-foreground">
              Manage bus routes and assign vehicles and drivers
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('list')}
                className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                title="List View"
                aria-label="Switch to list view"
              >
                <List className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2.5 transition-colors ${viewMode === 'map' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                title="Map View"
                aria-label="Switch to map view"
              >
                <Map className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={fetchRoutes}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh transport routes list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Route
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <RouteIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalRoutes}</p>
                <p className="text-sm text-muted-foreground">Total Routes</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <RouteIcon className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeRoutes}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <RouteIcon className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{morningRoutes}</p>
                <p className="text-sm text-muted-foreground">Morning Routes</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <RouteIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{afternoonRoutes}</p>
                <p className="text-sm text-muted-foreground">Afternoon Routes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px] max-w-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search routes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as RouteType | '')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Types</option>
              {ROUTE_TYPES.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {(search || typeFilter || statusFilter !== 'all') && (
              <button
                onClick={handleClearFilters}
                className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Map View */}
        {viewMode === 'map' && (
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="mb-4">
              <h3 className="font-medium text-foreground">Routes Map</h3>
              <p className="text-sm text-muted-foreground">
                {mapPolylines.length} routes with stops shown. Each route is displayed in a different color.
              </p>
              {routeDetails.length > 0 && (
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs">
                  {routeDetails.slice(0, 8).map((route, index) => (
                    <span key={route.id} className="flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: routeColors[index % routeColors.length] }}
                      ></span>
                      {route.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {mapPolylines.length > 0 || mapMarkers.length > 0 ? (
              <MapView
                markers={mapMarkers}
                polylines={mapPolylines}
                height="500px"
              />
            ) : (
              <div className="h-64 flex items-center justify-center bg-muted/50 rounded-lg">
                <div className="text-center">
                  <RouteIcon className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    {routes.length === 0
                      ? 'No routes created yet'
                      : routes.every((r) => r.stop_count === 0)
                      ? 'No routes have stops assigned. Add stops to routes to see them on the map.'
                      : 'Loading route data...'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Table */}
        {viewMode === 'list' && (
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Route
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Vehicle
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Driver
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Stops
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Schedule
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">Loading routes...</p>
                    </td>
                  </tr>
                ) : routes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <RouteIcon className="w-12 h-12 mx-auto text-muted-foreground/50" />
                      <p className="mt-2 text-sm text-muted-foreground">No routes found</p>
                      <button
                        onClick={openCreateModal}
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Create First Route
                      </button>
                    </td>
                  </tr>
                ) : (
                  routes.map((route) => (
                    <tr key={route.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium text-foreground">{route.name}</p>
                          {route.code && (
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{route.code}</code>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          route.route_type === 'morning'
                            ? 'bg-amber-100 text-amber-800'
                            : route.route_type === 'afternoon'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {ROUTE_TYPES.find(t => t.value === route.route_type)?.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {route.vehicle_number ? (
                          <div className="flex items-center gap-2">
                            <Bus className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm">{route.vehicle_number}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {route.driver_name ? (
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm">{route.driver_name}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{route.stop_count}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm">
                          {route.pickup_start_time && (
                            <p><span className="text-muted-foreground">Pickup:</span> {route.pickup_start_time}</p>
                          )}
                          {route.drop_start_time && (
                            <p><span className="text-muted-foreground">Drop:</span> {route.drop_start_time}</p>
                          )}
                          {!route.pickup_start_time && !route.drop_start_time && (
                            <span className="text-muted-foreground">Not set</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          route.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {route.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(route)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedRoute(route)
                              setIsDeleteDialogOpen(true)
                            }}
                            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Create/Edit Modal */}
        {(isCreateModalOpen || isEditModalOpen) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsCreateModalOpen(false)
                setIsEditModalOpen(false)
                setSelectedRoute(null)
                setDetailedRoute(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Create Route' : 'Edit Route'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedRoute(null)
                    setDetailedRoute(null)
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Route Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., Route A - North Zone"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Code
                    </label>
                    <input
                      type="text"
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., R-A"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    rows={2}
                    placeholder="Brief description of the route..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Route Type *
                    </label>
                    <select
                      value={formData.route_type}
                      onChange={(e) => setFormData({ ...formData, route_type: e.target.value as RouteType })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      {ROUTE_TYPES.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Vehicle
                    </label>
                    <select
                      value={formData.vehicle || ''}
                      onChange={(e) => setFormData({ ...formData, vehicle: e.target.value || undefined })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="">Select Vehicle</option>
                      {vehicles.map(v => (
                        <option key={v.id} value={v.id}>{v.vehicle_number} ({v.vehicle_type})</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Driver
                    </label>
                    <select
                      value={formData.driver || ''}
                      onChange={(e) => setFormData({ ...formData, driver: e.target.value || undefined })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="">Select Driver</option>
                      {driversList.map(d => (
                        <option key={d.id} value={d.id}>{d.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Helper
                    </label>
                    <select
                      value={formData.helper || ''}
                      onChange={(e) => setFormData({ ...formData, helper: e.target.value || undefined })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="">Select Helper</option>
                      {helpersList.map(h => (
                        <option key={h.id} value={h.id}>{h.full_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Pickup Start Time
                    </label>
                    <input
                      type="time"
                      value={formData.pickup_start_time || ''}
                      onChange={(e) => setFormData({ ...formData, pickup_start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Drop Start Time
                    </label>
                    <input
                      type="time"
                      value={formData.drop_start_time || ''}
                      onChange={(e) => setFormData({ ...formData, drop_start_time: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                  />
                  <label htmlFor="is_active" className="text-sm text-foreground">
                    Active
                  </label>
                </div>
                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateModalOpen(false)
                      setIsEditModalOpen(false)
                      setSelectedRoute(null)
                      setDetailedRoute(null)
                    }}
                    className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : isCreateModalOpen ? 'Create' : 'Update'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Dialog */}
        {isDeleteDialogOpen && selectedRoute && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedRoute(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Route</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedRoute.name}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedRoute(null)
                  }}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm font-medium bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
