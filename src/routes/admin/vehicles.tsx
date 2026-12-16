/**
 * Admin Vehicles Management Page
 * Manages school transport vehicles
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  Plus,
  RefreshCw,
  Bus,
  Edit,
  Trash2,
  Search,
  X,
  CheckCircle,
  Wrench,
  MapPin,
  AlertTriangle,
} from 'lucide-react'
import { transportService } from '../../services/api/transportApi'
import type {
  Vehicle,
  VehicleListItem,
  VehicleCreate,
  VehicleType,
  VehicleStatus,
} from '../../types/transport.types'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/vehicles')({
  component: VehiclesManager,
})

const vehicleTypeLabels: Record<VehicleType, string> = {
  bus: 'Bus',
  mini_bus: 'Mini Bus',
  van: 'Van',
  car: 'Car',
  other: 'Other',
}

const vehicleStatusLabels: Record<VehicleStatus, string> = {
  active: 'Active',
  under_maintenance: 'Under Maintenance',
  out_of_service: 'Out of Service',
  retired: 'Retired',
}

function VehiclesManager() {
  // State
  const [vehicles, setVehicles] = useState<VehicleListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null)

  // Form state
  const [formData, setFormData] = useState<VehicleCreate>({
    vehicle_number: '',
    vehicle_type: 'bus',
    make: '',
    model: '',
    year_of_manufacture: undefined,
    seating_capacity: 40,
    registration_expiry: '',
    insurance_expiry: '',
    fitness_expiry: '',
    pollution_expiry: '',
    is_gps_enabled: false,
    gps_device_id: '',
    status: 'active',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch vehicles
  const fetchVehicles = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { status?: VehicleStatus; vehicle_type?: VehicleType } = {}
      if (statusFilter !== 'all') {
        params.status = statusFilter as VehicleStatus
      }
      if (typeFilter !== 'all') {
        params.vehicle_type = typeFilter as VehicleType
      }
      const data = await transportService.getVehicles(params)
      let vehicleArray = Array.isArray(data) ? data : data.results || []

      // Apply client-side search filter
      if (search) {
        const searchLower = search.toLowerCase()
        vehicleArray = vehicleArray.filter(
          (v) =>
            v.vehicle_number.toLowerCase().includes(searchLower) ||
            v.make?.toLowerCase().includes(searchLower) ||
            v.model?.toLowerCase().includes(searchLower)
        )
      }

      setVehicles(vehicleArray)
    } catch (err) {
      console.error('Failed to fetch vehicles:', err)
      setError('Failed to load vehicles. Please try again.')
      setVehicles([])
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter, typeFilter])

  useEffect(() => {
    fetchVehicles()
  }, [fetchVehicles])

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setTypeFilter('all')
  }

  // Open create modal
  const openCreateModal = () => {
    setFormData({
      vehicle_number: '',
      vehicle_type: 'bus',
      make: '',
      model: '',
      year_of_manufacture: undefined,
      seating_capacity: 40,
      registration_expiry: '',
      insurance_expiry: '',
      fitness_expiry: '',
      pollution_expiry: '',
      is_gps_enabled: false,
      gps_device_id: '',
      status: 'active',
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = async (vehicleId: string) => {
    try {
      const vehicle = await transportService.getVehicle(vehicleId)
      setSelectedVehicle(vehicle)
      setFormData({
        vehicle_number: vehicle.vehicle_number,
        vehicle_type: vehicle.vehicle_type,
        make: vehicle.make || '',
        model: vehicle.model || '',
        year_of_manufacture: vehicle.year_of_manufacture || undefined,
        seating_capacity: vehicle.seating_capacity,
        registration_expiry: vehicle.registration_expiry || '',
        insurance_expiry: vehicle.insurance_expiry || '',
        fitness_expiry: vehicle.fitness_expiry || '',
        pollution_expiry: vehicle.pollution_expiry || '',
        is_gps_enabled: vehicle.is_gps_enabled,
        gps_device_id: vehicle.gps_device_id || '',
        status: vehicle.status,
        is_active: vehicle.is_active,
      })
      setIsEditModalOpen(true)
    } catch (err) {
      console.error('Failed to fetch vehicle details:', err)
      toast.error('Failed to load vehicle details')
    }
  }

  // Create vehicle
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        year_of_manufacture: formData.year_of_manufacture || undefined,
        registration_expiry: formData.registration_expiry || undefined,
        insurance_expiry: formData.insurance_expiry || undefined,
        fitness_expiry: formData.fitness_expiry || undefined,
        pollution_expiry: formData.pollution_expiry || undefined,
        gps_device_id: formData.is_gps_enabled ? formData.gps_device_id : undefined,
      }
      await transportService.createVehicle(payload)
      toast.success('Vehicle created successfully')
      setIsCreateModalOpen(false)
      fetchVehicles()
    } catch (err) {
      console.error('Failed to create vehicle:', err)
      toast.error('Failed to create vehicle')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update vehicle
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVehicle) return
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        year_of_manufacture: formData.year_of_manufacture || undefined,
        registration_expiry: formData.registration_expiry || undefined,
        insurance_expiry: formData.insurance_expiry || undefined,
        fitness_expiry: formData.fitness_expiry || undefined,
        pollution_expiry: formData.pollution_expiry || undefined,
        gps_device_id: formData.is_gps_enabled ? formData.gps_device_id : undefined,
      }
      await transportService.updateVehicle(selectedVehicle.id, payload)
      toast.success('Vehicle updated successfully')
      setIsEditModalOpen(false)
      setSelectedVehicle(null)
      fetchVehicles()
    } catch (err) {
      console.error('Failed to update vehicle:', err)
      toast.error('Failed to update vehicle')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete vehicle
  const handleDelete = async () => {
    if (!selectedVehicle) return
    setIsSubmitting(true)
    try {
      await transportService.deleteVehicle(selectedVehicle.id)
      toast.success('Vehicle deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedVehicle(null)
      fetchVehicles()
    } catch (err) {
      console.error('Failed to delete vehicle:', err)
      toast.error('Failed to delete vehicle')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stats
  const totalVehicles = vehicles.length
  const activeVehicles = vehicles.filter((v) => v.status === 'active').length
  const underMaintenance = vehicles.filter((v) => v.status === 'under_maintenance').length
  const gpsEnabled = vehicles.filter((v) => (v as Vehicle).is_gps_enabled).length

  // Status badge helper
  const getStatusBadge = (status: VehicleStatus) => {
    const colors: Record<VehicleStatus, string> = {
      active: 'bg-green-100 text-green-800',
      under_maintenance: 'bg-yellow-100 text-yellow-800',
      out_of_service: 'bg-red-100 text-red-800',
      retired: 'bg-gray-100 text-gray-800',
    }
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status]}`}>
        {vehicleStatusLabels[status]}
      </span>
    )
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Vehicles</h1>
            <p className="text-muted-foreground">Manage school transport vehicles and their details</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchVehicles}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh vehicles list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Vehicle
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Bus className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalVehicles}</p>
                <p className="text-sm text-muted-foreground">Total Vehicles</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeVehicles}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Wrench className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{underMaintenance}</p>
                <p className="text-sm text-muted-foreground">Under Maintenance</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <MapPin className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{gpsEnabled}</p>
                <p className="text-sm text-muted-foreground">GPS Enabled</p>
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
                  placeholder="Search vehicles..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="under_maintenance">Under Maintenance</option>
              <option value="out_of_service">Out of Service</option>
              <option value="retired">Retired</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Types</option>
              <option value="bus">Bus</option>
              <option value="mini_bus">Mini Bus</option>
              <option value="van">Van</option>
              <option value="car">Car</option>
              <option value="other">Other</option>
            </select>
            {(search || statusFilter !== 'all' || typeFilter !== 'all') && (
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

        {/* Table */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Vehicle
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Active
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
                      <p className="mt-2 text-sm text-muted-foreground">Loading vehicles...</p>
                    </td>
                  </tr>
                ) : vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center">
                      <Bus className="w-12 h-12 mx-auto text-muted-foreground/50" />
                      <p className="mt-2 text-sm text-muted-foreground">No vehicles found</p>
                      <button
                        onClick={openCreateModal}
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Add First Vehicle
                      </button>
                    </td>
                  </tr>
                ) : (
                  vehicles.map((vehicle) => (
                    <tr key={vehicle.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium text-foreground">{vehicle.vehicle_number}</p>
                          {(vehicle.make || vehicle.model) && (
                            <p className="text-sm text-muted-foreground">
                              {[vehicle.make, vehicle.model].filter(Boolean).join(' ')}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-foreground">{vehicleTypeLabels[vehicle.vehicle_type]}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-foreground">{vehicle.seating_capacity} seats</span>
                      </td>
                      <td className="px-4 py-4">{getStatusBadge(vehicle.status)}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            vehicle.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {vehicle.is_active ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(vehicle.id)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </button>
                          <button
                            onClick={async () => {
                              const v = await transportService.getVehicle(vehicle.id)
                              setSelectedVehicle(v)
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

        {/* Create/Edit Modal */}
        {(isCreateModalOpen || isEditModalOpen) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsCreateModalOpen(false)
                setIsEditModalOpen(false)
                setSelectedVehicle(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Add Vehicle' : 'Edit Vehicle'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedVehicle(null)
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-4">
                {/* Basic Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Vehicle Number *</label>
                    <input
                      type="text"
                      value={formData.vehicle_number}
                      onChange={(e) => setFormData({ ...formData, vehicle_number: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., CG04AB1234"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Vehicle Type *</label>
                    <select
                      value={formData.vehicle_type}
                      onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value as VehicleType })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      <option value="bus">Bus</option>
                      <option value="mini_bus">Mini Bus</option>
                      <option value="van">Van</option>
                      <option value="car">Car</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Make</label>
                    <input
                      type="text"
                      value={formData.make || ''}
                      onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., Tata"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Model</label>
                    <input
                      type="text"
                      value={formData.model || ''}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., Starbus"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Year</label>
                    <input
                      type="number"
                      min="1990"
                      max={new Date().getFullYear()}
                      value={formData.year_of_manufacture || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          year_of_manufacture: e.target.value ? parseInt(e.target.value) : undefined,
                        })
                      }
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., 2020"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Seating Capacity *</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={formData.seating_capacity}
                      onChange={(e) => setFormData({ ...formData, seating_capacity: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Status *</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as VehicleStatus })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      <option value="active">Active</option>
                      <option value="under_maintenance">Under Maintenance</option>
                      <option value="out_of_service">Out of Service</option>
                      <option value="retired">Retired</option>
                    </select>
                  </div>
                </div>

                {/* Document Expiry Dates */}
                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium text-foreground mb-3">Document Expiry Dates</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">Registration Expiry</label>
                      <input
                        type="date"
                        value={formData.registration_expiry || ''}
                        onChange={(e) => setFormData({ ...formData, registration_expiry: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">Insurance Expiry</label>
                      <input
                        type="date"
                        value={formData.insurance_expiry || ''}
                        onChange={(e) => setFormData({ ...formData, insurance_expiry: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Fitness Certificate Expiry
                      </label>
                      <input
                        type="date"
                        value={formData.fitness_expiry || ''}
                        onChange={(e) => setFormData({ ...formData, fitness_expiry: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Pollution Certificate Expiry
                      </label>
                      <input
                        type="date"
                        value={formData.pollution_expiry || ''}
                        onChange={(e) => setFormData({ ...formData, pollution_expiry: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                {/* GPS Settings */}
                <div className="border-t pt-4 mt-2">
                  <h4 className="font-medium text-foreground mb-3">GPS Settings</h4>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="is_gps_enabled"
                        checked={formData.is_gps_enabled}
                        onChange={(e) => setFormData({ ...formData, is_gps_enabled: e.target.checked })}
                        className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                      />
                      <label htmlFor="is_gps_enabled" className="text-sm text-foreground">
                        GPS Tracking Enabled
                      </label>
                    </div>
                    {formData.is_gps_enabled && (
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">GPS Device ID</label>
                        <input
                          type="text"
                          value={formData.gps_device_id || ''}
                          onChange={(e) => setFormData({ ...formData, gps_device_id: e.target.value })}
                          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                          placeholder="Enter GPS device ID"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Active Status */}
                <div className="flex items-center gap-2 border-t pt-4 mt-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                  />
                  <label htmlFor="is_active" className="text-sm text-foreground">
                    Vehicle is active in the system
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateModalOpen(false)
                      setIsEditModalOpen(false)
                      setSelectedVehicle(null)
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
        {isDeleteDialogOpen && selectedVehicle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedVehicle(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Vehicle</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedVehicle.vehicle_number}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedVehicle(null)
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
