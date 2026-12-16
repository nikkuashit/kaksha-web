/**
 * Admin Drivers Management Page
 * Full CRUD interface for managing drivers and helpers
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, User, Edit, Trash2, Search, X, Phone, Car } from 'lucide-react'
import { transportService } from '../../services/api/transportApi'
import type { Driver, DriverListItem, DriverCreate, DriverRole, VehicleListItem } from '../../types/transport.types'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/drivers')({
  component: DriversManager,
})

const DRIVER_ROLES: { value: DriverRole; label: string }[] = [
  { value: 'driver', label: 'Driver' },
  { value: 'helper', label: 'Helper' },
]

function DriversManager() {
  // State
  const [drivers, setDrivers] = useState<DriverListItem[]>([])
  const [vehicles, setVehicles] = useState<VehicleListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<DriverRole | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedDriver, setSelectedDriver] = useState<DriverListItem | null>(null)
  const [detailedDriver, setDetailedDriver] = useState<Driver | null>(null)

  // Form state
  const [formData, setFormData] = useState<DriverCreate>({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    address: '',
    role: 'driver',
    license_number: '',
    license_expiry: '',
    assigned_vehicle: undefined,
    emergency_contact_name: '',
    emergency_contact_phone: '',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch vehicles
  const fetchVehicles = useCallback(async () => {
    try {
      const data = await transportService.getVehicles({ is_active: true })
      setVehicles(data.results || [])
    } catch (err) {
      console.error('Failed to fetch vehicles:', err)
    }
  }, [])

  // Fetch drivers
  const fetchDrivers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { is_active?: boolean; role?: DriverRole } = {}
      if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active'
      }
      if (roleFilter) {
        params.role = roleFilter
      }
      const data = await transportService.getDrivers(params)
      let driversArray = Array.isArray(data) ? data : (data.results || [])

      // Apply client-side search filter
      if (search) {
        const searchLower = search.toLowerCase()
        driversArray = driversArray.filter(driver =>
          driver.full_name.toLowerCase().includes(searchLower) ||
          driver.phone.includes(search)
        )
      }

      setDrivers(driversArray)
    } catch (err) {
      console.error('Failed to fetch drivers:', err)
      setError('Failed to load drivers. Please try again.')
      setDrivers([])
    } finally {
      setIsLoading(false)
    }
  }, [search, roleFilter, statusFilter])

  useEffect(() => {
    fetchVehicles()
  }, [fetchVehicles])

  useEffect(() => {
    fetchDrivers()
  }, [fetchDrivers])

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setRoleFilter('')
    setStatusFilter('all')
  }

  // Open create modal
  const openCreateModal = () => {
    setFormData({
      first_name: '',
      last_name: '',
      phone: '',
      email: '',
      address: '',
      role: 'driver',
      license_number: '',
      license_expiry: '',
      assigned_vehicle: undefined,
      emergency_contact_name: '',
      emergency_contact_phone: '',
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = async (driver: DriverListItem) => {
    setSelectedDriver(driver)
    try {
      const detailed = await transportService.getDriver(driver.id)
      setDetailedDriver(detailed)
      setFormData({
        first_name: detailed.first_name,
        last_name: detailed.last_name,
        phone: detailed.phone,
        email: detailed.email || '',
        address: detailed.address || '',
        role: detailed.role,
        license_number: detailed.license_number || '',
        license_expiry: detailed.license_expiry || '',
        assigned_vehicle: detailed.assigned_vehicle || undefined,
        emergency_contact_name: detailed.emergency_contact_name || '',
        emergency_contact_phone: detailed.emergency_contact_phone || '',
        is_active: detailed.is_active,
      })
      setIsEditModalOpen(true)
    } catch (err) {
      console.error('Failed to fetch driver details:', err)
      toast.error('Failed to load driver details')
    }
  }

  // Create driver
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload: DriverCreate = {
        ...formData,
        assigned_vehicle: formData.assigned_vehicle || undefined,
      }
      await transportService.createDriver(payload)
      toast.success('Driver created successfully')
      setIsCreateModalOpen(false)
      fetchDrivers()
    } catch (err) {
      console.error('Failed to create driver:', err)
      toast.error('Failed to create driver')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update driver
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDriver) return
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        assigned_vehicle: formData.assigned_vehicle || undefined,
      }
      await transportService.updateDriver(selectedDriver.id, payload)
      toast.success('Driver updated successfully')
      setIsEditModalOpen(false)
      setSelectedDriver(null)
      setDetailedDriver(null)
      fetchDrivers()
    } catch (err) {
      console.error('Failed to update driver:', err)
      toast.error('Failed to update driver')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete driver
  const handleDelete = async () => {
    if (!selectedDriver) return
    setIsSubmitting(true)
    try {
      await transportService.deleteDriver(selectedDriver.id)
      toast.success('Driver deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedDriver(null)
      fetchDrivers()
    } catch (err) {
      console.error('Failed to delete driver:', err)
      toast.error('Failed to delete driver. They may have active routes assigned.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stats
  const totalDrivers = drivers.length
  const activeDrivers = drivers.filter(d => d.is_active).length
  const driversCount = drivers.filter(d => d.role === 'driver').length
  const helpersCount = drivers.filter(d => d.role === 'helper').length

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Drivers & Helpers</h1>
            <p className="text-muted-foreground">
              Manage transport staff and their assignments
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDrivers}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh drivers list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Driver
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalDrivers}</p>
                <p className="text-sm text-muted-foreground">Total Staff</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeDrivers}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Car className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{driversCount}</p>
                <p className="text-sm text-muted-foreground">Drivers</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <User className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{helpersCount}</p>
                <p className="text-sm text-muted-foreground">Helpers</p>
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
                  placeholder="Search drivers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as DriverRole | '')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Roles</option>
              {DRIVER_ROLES.map(role => (
                <option key={role.value} value={role.value}>{role.label}</option>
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
            {(search || roleFilter || statusFilter !== 'all') && (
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
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Assigned Vehicle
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
                      <p className="mt-2 text-sm text-muted-foreground">Loading drivers...</p>
                    </td>
                  </tr>
                ) : drivers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center">
                      <User className="w-12 h-12 mx-auto text-muted-foreground/50" />
                      <p className="mt-2 text-sm text-muted-foreground">No drivers found</p>
                      <button
                        onClick={openCreateModal}
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Add First Driver
                      </button>
                    </td>
                  </tr>
                ) : (
                  drivers.map((driver) => (
                    <tr key={driver.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">{driver.full_name}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          driver.role === 'driver'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {DRIVER_ROLES.find(r => r.value === driver.role)?.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{driver.phone}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {driver.assigned_vehicle_number ? (
                          <div className="flex items-center gap-2">
                            <Car className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm">{driver.assigned_vehicle_number}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          driver.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {driver.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(driver)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDriver(driver)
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
                setSelectedDriver(null)
                setDetailedDriver(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Add Driver/Helper' : 'Edit Driver/Helper'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedDriver(null)
                    setDetailedDriver(null)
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
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Address
                  </label>
                  <textarea
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Role *
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as DriverRole })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    >
                      {DRIVER_ROLES.map(role => (
                        <option key={role.value} value={role.value}>{role.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Assigned Vehicle
                    </label>
                    <select
                      value={formData.assigned_vehicle || ''}
                      onChange={(e) => setFormData({ ...formData, assigned_vehicle: e.target.value || undefined })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="">Select Vehicle</option>
                      {vehicles.map(v => (
                        <option key={v.id} value={v.id}>{v.vehicle_number}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {formData.role === 'driver' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        License Number
                      </label>
                      <input
                        type="text"
                        value={formData.license_number || ''}
                        onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        License Expiry
                      </label>
                      <input
                        type="date"
                        value={formData.license_expiry || ''}
                        onChange={(e) => setFormData({ ...formData, license_expiry: e.target.value })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Emergency Contact Name
                    </label>
                    <input
                      type="text"
                      value={formData.emergency_contact_name || ''}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Emergency Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={formData.emergency_contact_phone || ''}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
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
                      setSelectedDriver(null)
                      setDetailedDriver(null)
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
        {isDeleteDialogOpen && selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedDriver(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Driver</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedDriver.full_name}"? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedDriver(null)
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
