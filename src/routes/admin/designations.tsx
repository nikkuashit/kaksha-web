/**
 * Admin Designations Management Page
 * Full CRUD interface for managing job designations/titles
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, Briefcase, Users, Edit, Trash2, Search, X, Shield, CheckCircle } from 'lucide-react'
import { designationApi } from '../../services/api/hrApi'
import type { Designation, DesignationCreatePayload, DesignationCategory } from '../../types/hr.types'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/designations')({
  component: DesignationsManager,
})

const DESIGNATION_CATEGORIES: { value: DesignationCategory; label: string }[] = [
  { value: 'teaching', label: 'Teaching' },
  { value: 'non_teaching', label: 'Non-Teaching' },
  { value: 'administrative', label: 'Administrative' },
  { value: 'management', label: 'Management' },
]

function DesignationsManager() {
  // State
  const [designations, setDesignations] = useState<Designation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<DesignationCategory | ''>('')
  const [approverFilter, setApproverFilter] = useState<'all' | 'yes' | 'no'>('all')

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedDesignation, setSelectedDesignation] = useState<Designation | null>(null)

  // Form state
  const [formData, setFormData] = useState<DesignationCreatePayload>({
    name: '',
    code: '',
    category: 'teaching',
    level: 1,
    description: '',
    can_approve_leave: false,
    can_manage_department: false,
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch designations
  const fetchDesignations = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: { category?: string; can_approve_leave?: boolean; search?: string } = {}
      if (categoryFilter) {
        params.category = categoryFilter
      }
      if (approverFilter !== 'all') {
        params.can_approve_leave = approverFilter === 'yes'
      }
      if (search) {
        params.search = search
      }
      const data = await designationApi.getAll(params)
      // Handle both array and paginated response formats
      const desgArray = Array.isArray(data) ? data : (data as unknown as { results: Designation[] }).results || []
      setDesignations(desgArray)
    } catch (err) {
      console.error('Failed to fetch designations:', err)
      setError('Failed to load designations. Please try again.')
      setDesignations([])
    } finally {
      setIsLoading(false)
    }
  }, [search, categoryFilter, approverFilter])

  useEffect(() => {
    fetchDesignations()
  }, [fetchDesignations])

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setApproverFilter('all')
  }

  // Open create modal
  const openCreateModal = () => {
    setFormData({
      name: '',
      code: '',
      category: 'teaching',
      level: 1,
      description: '',
      can_approve_leave: false,
      can_manage_department: false,
      is_active: true,
    })
    setIsCreateModalOpen(true)
  }

  // Open edit modal
  const openEditModal = (designation: Designation) => {
    setSelectedDesignation(designation)
    setFormData({
      name: designation.name,
      code: designation.code,
      category: designation.category,
      level: designation.level,
      description: designation.description,
      can_approve_leave: designation.can_approve_leave,
      can_manage_department: designation.can_manage_department,
      is_active: designation.is_active,
    })
    setIsEditModalOpen(true)
  }

  // Create designation
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await designationApi.create(formData)
      toast.success('Designation created successfully')
      setIsCreateModalOpen(false)
      fetchDesignations()
    } catch (err) {
      console.error('Failed to create designation:', err)
      toast.error('Failed to create designation')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Update designation
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDesignation) {return}
    setIsSubmitting(true)
    try {
      await designationApi.update(selectedDesignation.id, formData)
      toast.success('Designation updated successfully')
      setIsEditModalOpen(false)
      setSelectedDesignation(null)
      fetchDesignations()
    } catch (err) {
      console.error('Failed to update designation:', err)
      toast.error('Failed to update designation')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete designation
  const handleDelete = async () => {
    if (!selectedDesignation) {return}
    setIsSubmitting(true)
    try {
      await designationApi.delete(selectedDesignation.id)
      toast.success('Designation deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedDesignation(null)
      fetchDesignations()
    } catch (err) {
      console.error('Failed to delete designation:', err)
      toast.error('Failed to delete designation. It may have employees assigned.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stats
  const totalDesignations = designations.length
  const activeDesignations = designations.filter(d => d.is_active).length
  const approverDesignations = designations.filter(d => d.can_approve_leave).length
  const totalEmployees = designations.reduce((sum, d) => sum + d.employee_count, 0)

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Designations</h1>
            <p className="text-muted-foreground">
              Manage job titles and designation hierarchy
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDesignations}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh designations list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Designation
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Briefcase className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalDesignations}</p>
                <p className="text-sm text-muted-foreground">Total Designations</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeDesignations}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{approverDesignations}</p>
                <p className="text-sm text-muted-foreground">Can Approve Leave</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalEmployees}</p>
                <p className="text-sm text-muted-foreground">Total Employees</p>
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
                  placeholder="Search designations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as DesignationCategory | '')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Categories</option>
              {DESIGNATION_CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
            <select
              value={approverFilter}
              onChange={(e) => setApproverFilter(e.target.value as 'all' | 'yes' | 'no')}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Approvers</option>
              <option value="yes">Can Approve Leave</option>
              <option value="no">Cannot Approve</option>
            </select>
            {(search || categoryFilter || approverFilter !== 'all') && (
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
                    Designation
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Level
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Permissions
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Employees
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
                      <p className="mt-2 text-sm text-muted-foreground">Loading designations...</p>
                    </td>
                  </tr>
                ) : designations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <Briefcase className="w-12 h-12 mx-auto text-muted-foreground/50" />
                      <p className="mt-2 text-sm text-muted-foreground">No designations found</p>
                      <button
                        onClick={openCreateModal}
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Create First Designation
                      </button>
                    </td>
                  </tr>
                ) : (
                  designations.map((desig) => (
                    <tr key={desig.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium text-foreground">{desig.name}</p>
                          {desig.description && (
                            <p className="text-sm text-muted-foreground line-clamp-1">{desig.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <code className="px-2 py-1 bg-muted rounded text-sm">{desig.code}</code>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          desig.category === 'teaching'
                            ? 'bg-blue-100 text-blue-800'
                            : desig.category === 'non_teaching'
                            ? 'bg-purple-100 text-purple-800'
                            : desig.category === 'administrative'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-cyan-100 text-cyan-800'
                        }`}>
                          {DESIGNATION_CATEGORIES.find(c => c.value === desig.category)?.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-medium">
                          {desig.level}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          {desig.can_approve_leave && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                              Approver
                            </span>
                          )}
                          {desig.can_manage_department && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              Manager
                            </span>
                          )}
                          {!desig.can_approve_leave && !desig.can_manage_department && (
                            <span className="text-sm text-muted-foreground">None</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-foreground">{desig.employee_count}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          desig.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {desig.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(desig)}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDesignation(desig)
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
                setSelectedDesignation(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isCreateModalOpen ? 'Create Designation' : 'Edit Designation'}
                </h2>
                <button
                  onClick={() => {
                    setIsCreateModalOpen(false)
                    setIsEditModalOpen(false)
                    setSelectedDesignation(null)
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Designation Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="e.g., Principal, Teacher, Clerk"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Code *
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="e.g., PRIN"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Level *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={formData.level}
                      onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value, 10) || 1 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-1">Higher = More seniority</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as DesignationCategory })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    required
                  >
                    {DESIGNATION_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    rows={3}
                    placeholder="Brief description of the role..."
                  />
                </div>
                <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm font-medium text-foreground">Permissions</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="can_approve_leave"
                      checked={formData.can_approve_leave}
                      onChange={(e) => setFormData({ ...formData, can_approve_leave: e.target.checked })}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                    />
                    <label htmlFor="can_approve_leave" className="text-sm text-foreground">
                      Can approve leave requests
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="can_manage_department"
                      checked={formData.can_manage_department}
                      onChange={(e) => setFormData({ ...formData, can_manage_department: e.target.checked })}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                    />
                    <label htmlFor="can_manage_department" className="text-sm text-foreground">
                      Can manage department
                    </label>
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
                      setSelectedDesignation(null)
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
        {isDeleteDialogOpen && selectedDesignation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedDesignation(null)
              }}
            />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Designation</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedDesignation.name}"? This action cannot be undone.
                {selectedDesignation.employee_count > 0 && (
                  <span className="block mt-2 text-destructive font-medium">
                    Warning: This designation has {selectedDesignation.employee_count} employee(s) assigned.
                  </span>
                )}
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setIsDeleteDialogOpen(false)
                    setSelectedDesignation(null)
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
