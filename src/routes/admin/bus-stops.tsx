/**
 * Admin Bus Stops Management Page
 * Full CRUD interface for managing bus stops / pickup points
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, MapPin, Edit, Trash2, Search, X, Users, Map, List } from 'lucide-react'
import { transportService } from '../../services/api/transportApi'
import type { BusStop, BusStopListItem, BusStopCreate, BusStopType } from '../../types/transport.types'
import { toast } from 'sonner'
import { MapView, LocationPicker } from '../../components/shared/maps'
import type { MapMarker } from '../../components/shared/maps'

export const Route = createFileRoute('/admin/bus-stops')({
  component: BusStopsManager,
})

const STOP_TYPES: { value: BusStopType; label: string }[] = [
  { value: 'pickup', label: 'Pickup Only' },
  { value: 'drop', label: 'Drop Only' },
  { value: 'both', label: 'Both' },
]

function BusStopsManager() {
  // State
  const [busStops, setBusStops] = useState<BusStopListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')

  // Filters
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<BusStopType | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedStop, setSelectedStop] = useState<BusStopListItem | null>(null)
  const [detailedStop, setDetailedStop] = useState<BusStop | null>(null)

  // Form state
  const [formData, setFormData] = useState<BusStopCreate>({
    name: '',
    code: '',
    address: '',
    landmark: '',
    latitude: undefined,
    longitude: undefined,
    stop_type: 'both',
    max_students: undefined,
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch bus stops
  const fetchBusStops = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { is_active?: boolean; stop_type?: BusStopType } = {}
      if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active'
      }
      if (typeFilter) {
        params.stop_type = typeFilter
      }
      const data = await transportService.getBusStops(params)
      let stopsArray = Array.isArray(data) ? data : (data.results || [])

      // Apply client-side search filter
      if (search) {
        const searchLower = search.toLowerCase()
        stopsArray = stopsArray.filter(stop =>
          stop.name.toLowerCase().includes(searchLower) ||
          stop.code?.toLowerCase().includes(searchLower)
        )
      }

      setBusStops(stopsArray)
    } catch (err) {
      console.error('Failed to fetch bus stops:', err)
      setError('Failed to load bus stops. Please try again.')
      setBusStops([])
    } finally {
      setIsLoading(false)
    }
  }, [search, typeFilter, statusFilter])

  useEffect(() => {
    fetchBusStops()
  }, [fetchBusStops])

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
      address: '',
      landmark: '',
      latitude: undefined,
      longitude: undefined,
      stop_type: 'both',
      max_students: undefined,
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = async (stop: BusStopListItem) => {
    setSelectedStop(stop)
    try {
      const detailed = await transportService.getBusStop(stop.id)
      setDetailedStop(detailed)
      setFormData({
        name: detailed.name,
        code: detailed.code || '',
        address: detailed.address || '',
        landmark: detailed.landmark || '',
        latitude: detailed.latitude || undefined,
        longitude: detailed.longitude || undefined,
        stop_type: detailed.stop_type,
        max_students: detailed.max_students || undefined,
        is_active: detailed.is_active,
      })
      setIsEditModalOpen(true)
    } catch (err) {
      console.error('Failed to fetch bus stop details:', err)
      toast.error('Failed to load bus stop details')
    }
  }

  // Create bus stop
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await transportService.createBusStop(formData)
      toast.success('Bus stop created successfully')
      setIsCreateModalOpen(false)
      fetchBusStops()
    } catch (err) {
      console.error('Failed to create bus stop:', err)
      toast.error('Failed to create bus stop')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update bus stop
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStop) return
    setIsSubmitting(true)
    try {
      await transportService.updateBusStop(selectedStop.id, formData)
      toast.success('Bus stop updated successfully')
      setIsEditModalOpen(false)
      setSelectedStop(null)
      setDetailedStop(null)
      fetchBusStops()
    } catch (err) {
      console.error('Failed to update bus stop:', err)
      toast.error('Failed to update bus stop')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete bus stop
  const handleDelete = async () => {
    if (!selectedStop) return
    setIsSubmitting(true)
    try {
      await transportService.deleteBusStop(selectedStop.id)
      toast.success('Bus stop deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedStop(null)
      fetchBusStops()
    } catch (err) {
      console.error('Failed to delete bus stop:', err)
      toast.error('Failed to delete bus stop. It may have students or routes assigned.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stats
  const totalStops = busStops.length
  const activeStops = busStops.filter(s => s.is_active).length
  const pickupStops = busStops.filter(s => s.stop_type === 'pickup' || s.stop_type === 'both').length
  const dropStops = busStops.filter(s => s.stop_type === 'drop' || s.stop_type === 'both').length

  // Map markers computed from bus stops
  const mapMarkers: MapMarker[] = useMemo(() => {
    return busStops
      .filter((stop) => stop.latitude && stop.longitude)
      .map((stop) => ({
        id: stop.id,
        lat: stop.latitude!,
        lng: stop.longitude!,
        label: stop.name,
        color: stop.stop_type === 'pickup' ? 'blue' : stop.stop_type === 'drop' ? 'purple' : 'green',
        popup: (
          <div className="space-y-1">
            <p className="font-medium">{stop.name}</p>
            {stop.code && <p className="text-xs text-gray-500">Code: {stop.code}</p>}
            <p className="text-xs">Type: {STOP_TYPES.find(t => t.value === stop.stop_type)?.label}</p>
            {stop.max_students && <p className="text-xs">Max Students: {stop.max_students}</p>}
            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs ${stop.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
              {stop.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        ),
      }))
  }, [busStops])

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Bus Stops</h1>
            <p className="text-muted-foreground">
              Manage pickup and drop points for school transport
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
              onClick={fetchBusStops}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh bus stops list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Bus Stop
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalStops}</p>
                <p className="text-sm text-muted-foreground">Total Stops</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <MapPin className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeStops}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{pickupStops}</p>
                <p className="text-sm text-muted-foreground">Pickup Points</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{dropStops}</p>
                <p className="text-sm text-muted-foreground">Drop Points</p>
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
                  placeholder="Search bus stops..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as BusStopType | '')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Types</option>
              {STOP_TYPES.map(type => (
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
              <h3 className="font-medium text-foreground">Bus Stops Map</h3>
              <p className="text-sm text-muted-foreground">
                {mapMarkers.length} stops with coordinates shown. Click a marker to view details.
              </p>
              <div className="flex items-center gap-4 mt-2 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-blue-500"></span> Pickup
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-purple-500"></span> Drop
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-green-500"></span> Both
                </span>
              </div>
            </div>
            {mapMarkers.length > 0 ? (
              <MapView markers={mapMarkers} height="500px" />
            ) : (
              <div className="h-64 flex items-center justify-center bg-muted/50 rounded-lg">
                <div className="text-center">
                  <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    No bus stops with coordinates to display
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
                    Stop Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Max Students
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
                    <td colSpan={7} className="px-4 py-8 text-center">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">Loading bus stops...</p>
                    </td>
                  </tr>
                ) : busStops.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center">
                      <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50" />
                      <p className="mt-2 text-sm text-muted-foreground">No bus stops found</p>
                      <button
                        onClick={openCreateModal}
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Create First Bus Stop
                      </button>
                    </td>
                  </tr>
                ) : (
                  busStops.map((stop) => (
                    <tr key={stop.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">{stop.name}</p>
                      </td>
                      <td className="px-4 py-4">
                        {stop.code ? (
                          <code className="px-2 py-1 bg-muted rounded text-sm">{stop.code}</code>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          stop.stop_type === 'pickup'
                            ? 'bg-blue-100 text-blue-800'
                            : stop.stop_type === 'drop'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {STOP_TYPES.find(t => t.value === stop.stop_type)?.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {stop.latitude && stop.longitude ? (
                          <code className="px-2 py-1 bg-muted rounded text-xs">
                            {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                          </code>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not set</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-foreground">
                          {stop.max_students || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          stop.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {stop.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(stop)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStop(stop)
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
                setSelectedStop(null)
                setDetailedStop(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Create Bus Stop' : 'Edit Bus Stop'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedStop(null)
                    setDetailedStop(null)
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Stop Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="e.g., Sector 5 Bus Stop"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Code
                    </label>
                    <input
                      type="text"
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., S5"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Type *
                    </label>
                    <select
                      value={formData.stop_type}
                      onChange={(e) => setFormData({ ...formData, stop_type: e.target.value as BusStopType })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      {STOP_TYPES.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Address
                  </label>
                  <input
                    type="text"
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Full address..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Landmark
                  </label>
                  <input
                    type="text"
                    value={formData.landmark || ''}
                    onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Near landmark..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Location
                  </label>
                  <LocationPicker
                    value={formData.latitude && formData.longitude ? { lat: formData.latitude, lng: formData.longitude } : undefined}
                    onChange={(location) => setFormData({ ...formData, latitude: location.lat, longitude: location.lng })}
                    height="200px"
                  />
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <input
                        type="number"
                        step="any"
                        value={formData.latitude || ''}
                        onChange={(e) => setFormData({ ...formData, latitude: e.target.value ? parseFloat(e.target.value) : undefined })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        placeholder="Latitude (e.g., 22.0158)"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        step="any"
                        value={formData.longitude || ''}
                        onChange={(e) => setFormData({ ...formData, longitude: e.target.value ? parseFloat(e.target.value) : undefined })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        placeholder="Longitude (e.g., 82.5951)"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Max Students
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.max_students || ''}
                    onChange={(e) => setFormData({ ...formData, max_students: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Maximum number of students"
                  />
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
                      setSelectedStop(null)
                      setDetailedStop(null)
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
        {isDeleteDialogOpen && selectedStop && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedStop(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Bus Stop</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedStop.name}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedStop(null)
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
