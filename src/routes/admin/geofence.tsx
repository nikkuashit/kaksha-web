/**
 * Admin Geofence Configuration Page
 * Manages attendance location settings for staff check-in boundaries
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, MapPin, Edit, Trash2, Search, X, Star, CheckCircle, Map, List } from 'lucide-react'
import { transportService } from '../../services/api/transportApi'
import type { AttendanceLocation, AttendanceLocationCreate } from '../../types/transport.types'
import { toast } from 'sonner'
import { MapView, LocationPicker } from '../../components/shared/maps'
import type { MapCircle } from '../../components/shared/maps'

export const Route = createFileRoute('/admin/geofence')({
  component: GeofenceManager,
})

function GeofenceManager() {
  // State
  const [locations, setLocations] = useState<AttendanceLocation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // View mode
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<AttendanceLocation | null>(null)

  // Form state
  const [formData, setFormData] = useState<AttendanceLocationCreate>({
    name: '',
    description: '',
    latitude: 0,
    longitude: 0,
    radius_meters: 500,
    is_primary: false,
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch locations
  const fetchLocations = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { is_active?: boolean } = {}
      if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active'
      }
      const data = await transportService.getAttendanceLocations(params)
      let locArray = Array.isArray(data) ? data : (data.results || [])

      // Apply client-side search filter
      if (search) {
        const searchLower = search.toLowerCase()
        locArray = locArray.filter(loc =>
          loc.name.toLowerCase().includes(searchLower) ||
          loc.description?.toLowerCase().includes(searchLower)
        )
      }

      setLocations(locArray)
    } catch (err) {
      console.error('Failed to fetch attendance locations:', err)
      setError('Failed to load attendance locations. Please try again.')
      setLocations([])
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    fetchLocations()
  }, [fetchLocations])

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setStatusFilter('all')
  }

  // Open create modal
  const openCreateModal = () => {
    setFormData({
      name: '',
      description: '',
      latitude: 0,
      longitude: 0,
      radius_meters: 500,
      is_primary: false,
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = (location: AttendanceLocation) => {
    setSelectedLocation(location)
    setFormData({
      name: location.name,
      description: location.description || '',
      latitude: location.latitude,
      longitude: location.longitude,
      radius_meters: location.radius_meters,
      is_primary: location.is_primary,
      is_active: location.is_active,
    })
    setIsEditModalOpen(true)
  }

  // Create location
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      // Truncate coordinates to 7 decimal places to fit backend DecimalField(max_digits=10, decimal_places=7)
      const payload = {
        ...formData,
        latitude: parseFloat(Number(formData.latitude).toFixed(7)),
        longitude: parseFloat(Number(formData.longitude).toFixed(7)),
      }
      await transportService.createAttendanceLocation(payload)
      toast.success('Attendance location created successfully')
      setIsCreateModalOpen(false)
      fetchLocations()
    } catch (err) {
      console.error('Failed to create attendance location:', err)
      toast.error('Failed to create attendance location')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update location
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLocation) return
    setIsSubmitting(true)
    try {
      // Truncate coordinates to 7 decimal places to fit backend DecimalField(max_digits=10, decimal_places=7)
      const payload = {
        ...formData,
        latitude: parseFloat(Number(formData.latitude).toFixed(7)),
        longitude: parseFloat(Number(formData.longitude).toFixed(7)),
      }
      await transportService.updateAttendanceLocation(selectedLocation.id, payload)
      toast.success('Attendance location updated successfully')
      setIsEditModalOpen(false)
      setSelectedLocation(null)
      fetchLocations()
    } catch (err) {
      console.error('Failed to update attendance location:', err)
      toast.error('Failed to update attendance location')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete location
  const handleDelete = async () => {
    if (!selectedLocation) return
    setIsSubmitting(true)
    try {
      await transportService.deleteAttendanceLocation(selectedLocation.id)
      toast.success('Attendance location deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedLocation(null)
      fetchLocations()
    } catch (err) {
      console.error('Failed to delete attendance location:', err)
      toast.error('Failed to delete attendance location')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Set as primary
  const handleSetPrimary = async (location: AttendanceLocation) => {
    try {
      await transportService.updateAttendanceLocation(location.id, { is_primary: true })
      toast.success(`${location.name} set as primary location`)
      fetchLocations()
    } catch (err) {
      console.error('Failed to set primary location:', err)
      toast.error('Failed to set primary location')
    }
  }

  // Stats
  const totalLocations = locations.length
  const activeLocations = locations.filter(l => l.is_active).length
  const primaryLocation = locations.find(l => l.is_primary)

  // Map circles for visualization
  const mapCircles: MapCircle[] = useMemo(() => {
    return locations.map((loc) => ({
      id: loc.id,
      lat: Number(loc.latitude),
      lng: Number(loc.longitude),
      radius: loc.radius_meters,
      color: loc.is_primary ? '#22c55e' : loc.is_active ? '#3b82f6' : '#9ca3af',
      fillColor: loc.is_primary ? '#22c55e' : loc.is_active ? '#3b82f6' : '#9ca3af',
      fillOpacity: 0.2,
      label: `${loc.name} (${loc.radius_meters}m)`,
    }))
  }, [locations])

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Geofence Settings</h1>
            <p className="text-muted-foreground">
              Configure attendance location boundaries for staff check-in
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center bg-muted rounded-lg p-1">
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="List View"
                aria-label="Switch to list view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'map'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Map View"
                aria-label="Switch to map view"
              >
                <Map className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={fetchLocations}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh geofence locations list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Location
            </button>
          </div>
        </div>

        {/* Primary Location Alert */}
        {primaryLocation && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Star className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-green-800">Primary Location: {primaryLocation.name}</p>
                <p className="text-sm text-green-600">
                  Coordinates: {Number(primaryLocation.latitude).toFixed(6)}, {Number(primaryLocation.longitude).toFixed(6)} |
                  Radius: {primaryLocation.radius_meters}m
                </p>
              </div>
            </div>
          </div>
        )}

        {!primaryLocation && !isLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <MapPin className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-amber-800">No Primary Location Set</p>
                <p className="text-sm text-amber-600">
                  Create a location and set it as primary for staff attendance check-in
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalLocations}</p>
                <p className="text-sm text-muted-foreground">Total Locations</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeLocations}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{primaryLocation ? 1 : 0}</p>
                <p className="text-sm text-muted-foreground">Primary</p>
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
                  placeholder="Search locations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {(search || statusFilter !== 'all') && (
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
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="font-medium text-foreground">Geofence Locations Map</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Green circle = Primary location | Blue = Active | Gray = Inactive
              </p>
            </div>
            {isLoading ? (
              <div className="p-8 text-center">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">Loading map...</p>
              </div>
            ) : locations.length === 0 ? (
              <div className="p-8 text-center">
                <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">No locations to display on map</p>
              </div>
            ) : (
              <MapView
                circles={mapCircles}
                height="500px"
                center={primaryLocation ? [Number(primaryLocation.latitude), Number(primaryLocation.longitude)] : undefined}
                zoom={primaryLocation ? 15 : 14}
              />
            )}
          </div>
        )}

        {/* Table View */}
        {viewMode === 'list' && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Coordinates
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Radius
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Primary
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
                      <td colSpan={6} className="px-4 py-8 text-center">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-sm text-muted-foreground">Loading locations...</p>
                      </td>
                    </tr>
                  ) : locations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center">
                        <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50" />
                        <p className="mt-2 text-sm text-muted-foreground">No attendance locations found</p>
                        <button
                          onClick={openCreateModal}
                          className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                        >
                          Create First Location
                        </button>
                      </td>
                    </tr>
                  ) : (
                    locations.map((loc) => (
                      <tr key={loc.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-4">
                          <div>
                            <p className="font-medium text-foreground">{loc.name}</p>
                            {loc.description && (
                              <p className="text-sm text-muted-foreground line-clamp-1">{loc.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <code className="px-2 py-1 bg-muted rounded text-sm">
                            {Number(loc.latitude).toFixed(6)}, {Number(loc.longitude).toFixed(6)}
                          </code>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-sm font-medium text-foreground">{loc.radius_meters}m</span>
                        </td>
                        <td className="px-4 py-4">
                          {loc.is_primary ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              <Star className="w-3 h-3" /> Primary
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSetPrimary(loc)}
                              className="text-xs text-muted-foreground hover:text-primary transition-colors"
                            >
                              Set as Primary
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            loc.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {loc.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(loc)}
                              className="p-2 hover:bg-muted rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4 text-muted-foreground" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedLocation(loc)
                                setIsDeleteDialogOpen(true)
                              }}
                              className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                              title="Delete"
                              disabled={loc.is_primary}
                            >
                              <Trash2 className={`w-4 h-4 ${loc.is_primary ? 'text-muted-foreground/30' : 'text-destructive'}`} />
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
                setSelectedLocation(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Create Attendance Location' : 'Edit Attendance Location'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedLocation(null)
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Location Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="e.g., School Campus"
                    required
                  />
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
                    placeholder="Brief description of the location..."
                  />
                </div>

                {/* Location Picker */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Select Location on Map
                  </label>
                  <LocationPicker
                    value={formData.latitude && formData.longitude ? { lat: formData.latitude, lng: formData.longitude } : undefined}
                    onChange={(loc) => setFormData({ ...formData, latitude: loc.lat, longitude: loc.lng })}
                    height="200px"
                    showRadius={true}
                    radius={formData.radius_meters}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Latitude *
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="22.0158"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Longitude *
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="82.5951"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Radius (meters) *
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="5000"
                    value={formData.radius_meters}
                    onChange={(e) => setFormData({ ...formData, radius_meters: parseInt(e.target.value) || 500 })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="500"
                    required
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Staff must be within this radius to check-in (50-5000 meters)
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_primary"
                      checked={formData.is_primary}
                      onChange={(e) => setFormData({ ...formData, is_primary: e.target.checked })}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                    />
                    <label htmlFor="is_primary" className="text-sm text-foreground">
                      Primary Location
                    </label>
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
                </div>
                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateModalOpen(false)
                      setIsEditModalOpen(false)
                      setSelectedLocation(null)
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
        {isDeleteDialogOpen && selectedLocation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedLocation(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Attendance Location</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedLocation.name}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedLocation(null)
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
