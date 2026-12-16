/**
 * Admin Grade Types Management Page
 * CRUD interface for managing grade type definitions (Nursery, Pre-KG, KG, Class 1-12)
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { GradeTypesTable, GradeTypeModal } from '../../components/admin/grade-types'
import { ConfirmDialog, StatsCard, StatsGrid } from '../../components/shared'
import { Plus, RefreshCw, GraduationCap, Layers, Search, X, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  academicsService,
  type GradeType,
  type GradeTypeCreatePayload,
  type GradeTypeUpdatePayload,
  type GradeCategory,
} from '../../services/api/academicsApi'

export const Route = createFileRoute('/admin/grade-types')({
  component: GradeTypesManager,
})

function GradeTypesManager() {
  // State
  const [gradeTypes, setGradeTypes] = useState<GradeType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Sorting
  const [sortField, setSortField] = useState<string>('display_order')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isInitializeDialogOpen, setIsInitializeDialogOpen] = useState(false)
  const [selectedGradeType, setSelectedGradeType] = useState<GradeType | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)

  // Fetch grade types
  const fetchGradeTypes = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: {
        category?: GradeCategory
        is_active?: boolean
        search?: string
        ordering?: string
      } = {}

      if (categoryFilter) {
        params.category = categoryFilter as GradeCategory
      }
      if (statusFilter === 'active') {
        params.is_active = true
      } else if (statusFilter === 'inactive') {
        params.is_active = false
      }
      if (search) {
        params.search = search
      }
      // Add ordering
      const orderPrefix = sortDirection === 'desc' ? '-' : ''
      params.ordering = `${orderPrefix}${sortField}`

      const response = await academicsService.getGradeTypes(params)
      setGradeTypes(response.results || [])
      setTotalCount(response.count || 0)
    } catch (err) {
      console.error('Failed to fetch grade types:', err)
      setError('Failed to load grade types. Please try again.')
      setGradeTypes([])
    } finally {
      setIsLoading(false)
    }
  }, [categoryFilter, statusFilter, search, sortField, sortDirection])

  useEffect(() => {
    fetchGradeTypes()
  }, [fetchGradeTypes])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [categoryFilter, statusFilter])

  // Handle sort
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setStatusFilter('')
    setCurrentPage(1)
  }

  // Create/Update grade type
  const handleSubmitGradeType = async (
    data: GradeTypeCreatePayload | GradeTypeUpdatePayload,
    isEdit: boolean
  ) => {
    if (isEdit && selectedGradeType) {
      await academicsService.updateGradeType(selectedGradeType.id, data)
    } else {
      await academicsService.createGradeType(data as GradeTypeCreatePayload)
    }
    fetchGradeTypes()
    setIsModalOpen(false)
    setSelectedGradeType(null)
  }

  // Delete grade type
  const handleDeleteGradeType = async () => {
    if (!selectedGradeType) return

    setIsDeleting(true)
    try {
      await academicsService.deleteGradeType(selectedGradeType.id)
      toast.success('Grade type deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedGradeType(null)
      fetchGradeTypes()
    } catch (err) {
      console.error('Failed to delete grade type:', err)
      const errMsg = err instanceof Error ? err.message : 'Failed to delete grade type. Please try again.'
      toast.error(errMsg)
    } finally {
      setIsDeleting(false)
    }
  }

  // Initialize default grade types
  const handleInitializeDefaults = async () => {
    setIsInitializing(true)
    try {
      const result = await academicsService.initializeDefaultGradeTypes()
      toast.success(`${result.message} (${result.created_count} created)`)
      setIsInitializeDialogOpen(false)
      fetchGradeTypes()
    } catch (err) {
      console.error('Failed to initialize default grade types:', err)
      const errMsg = err instanceof Error ? err.message : 'Failed to initialize default grade types.'
      toast.error(errMsg)
    } finally {
      setIsInitializing(false)
    }
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize)

  // Stats
  const totalGradeTypes = totalCount
  const activeGradeTypes = gradeTypes.filter(gt => gt.is_active).length
  const categoryCounts = gradeTypes.reduce((acc, gt) => {
    acc[gt.category] = (acc[gt.category] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const hasFilters = search || categoryFilter || statusFilter

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Grade Types</h1>
            <p className="text-muted-foreground">
              Configure grade definitions (Nursery, Pre-KG, KG, Class 1-12)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchGradeTypes}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh grade types list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            {gradeTypes.length === 0 && !isLoading && (
              <button
                onClick={() => setIsInitializeDialogOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 text-amber-700 bg-amber-50 border border-amber-200 font-medium rounded-lg hover:bg-amber-100 transition-colors"
              >
                <Sparkles className="w-5 h-5" />
                Initialize Defaults
              </button>
            )}
            <button
              onClick={() => {
                setSelectedGradeType(null)
                setIsModalOpen(true)
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Grade Type
            </button>
          </div>
        </div>

        {/* Stats */}
        <StatsGrid columns={4}>
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            value={totalGradeTypes}
            label="Total Grade Types"
          />
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            value={activeGradeTypes}
            label="Active"
          />
          <StatsCard
            icon={Layers}
            iconBgColor="bg-pink-100"
            iconColor="text-pink-600"
            value={categoryCounts['pre_primary'] || 0}
            label="Pre-Primary"
          />
          <StatsCard
            icon={Layers}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            value={(categoryCounts['primary'] || 0) + (categoryCounts['middle'] || 0) + (categoryCounts['secondary'] || 0) + (categoryCounts['senior_secondary'] || 0)}
            label="School Grades"
          />
        </StatsGrid>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search grade types..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Categories</option>
              <option value="pre_primary">Pre-Primary</option>
              <option value="primary">Primary (1-5)</option>
              <option value="middle">Middle School (6-8)</option>
              <option value="secondary">Secondary (9-10)</option>
              <option value="senior_secondary">Senior Secondary (11-12)</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            {/* Clear Filters */}
            {hasFilters && (
              <button
                onClick={handleClearFilters}
                className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Clear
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
        <GradeTypesTable
          gradeTypes={gradeTypes}
          isLoading={isLoading}
          onEdit={(gradeType) => {
            setSelectedGradeType(gradeType)
            setIsModalOpen(true)
          }}
          onDelete={(gradeType) => {
            setSelectedGradeType(gradeType)
            setIsDeleteDialogOpen(true)
          }}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between bg-white rounded-lg border border-border p-4">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} grade types
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                        currentPage === pageNum
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Grade Type Modal */}
        <GradeTypeModal
          isOpen={isModalOpen}
          gradeType={selectedGradeType}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedGradeType(null)
          }}
          onSubmit={handleSubmitGradeType}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete Grade Type"
          message={`Are you sure you want to delete "${selectedGradeType?.name}"? This will affect any grades using this type. This action cannot be undone.`}
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteGradeType}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedGradeType(null)
          }}
        />

        {/* Initialize Defaults Confirmation */}
        <ConfirmDialog
          isOpen={isInitializeDialogOpen}
          title="Initialize Default Grade Types"
          message="This will create the standard grade types (Nursery, Pre-KG, KG, Class 1-12). Any existing grade types with the same numbers will be skipped. Continue?"
          confirmText="Initialize"
          variant="info"
          isLoading={isInitializing}
          onConfirm={handleInitializeDefaults}
          onClose={() => setIsInitializeDialogOpen(false)}
        />
      </div>
    </AdminLayout>
  )
}
