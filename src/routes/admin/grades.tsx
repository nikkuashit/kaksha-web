/**
 * Admin Grades Management Page
 * Full CRUD interface for managing grades (class levels)
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { GradesTable, GradeModal, AllocationPanel } from '../../components/admin/grades'
import { ConfirmDialog, StatsCard, StatsGrid } from '../../components/shared'
import { Plus, RefreshCw, GraduationCap, Layers, Users, BookOpen, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  academicsService,
  type Grade,
  type AcademicYear,
  type GradeCreatePayload,
  type GradeUpdatePayload,
} from '../../services/api/academicsApi'

export const Route = createFileRoute('/admin/grades')({
  component: GradesManager,
})

function GradesManager() {
  const navigate = useNavigate()

  // State
  const [grades, setGrades] = useState<Grade[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [academicYearFilter, setAcademicYearFilter] = useState<string>('')

  // Sorting
  const [sortField, setSortField] = useState<string>('number')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null)

  // Allocation
  const [allocatingGrade, setAllocatingGrade] = useState<Grade | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch reference data (academic years)
  const fetchReferenceData = useCallback(async () => {
    try {
      const yearsRes = await academicsService.getAcademicYears({ is_active: true })
      setAcademicYears(yearsRes.results || [])

      // Get current academic year
      try {
        const currentYear = await academicsService.getCurrentAcademicYear()
        setCurrentAcademicYear(currentYear)
        // Default filter to current academic year
        if (!academicYearFilter) {
          setAcademicYearFilter(currentYear.id.toString())
        }
      } catch {
        // Use first active year if current endpoint fails
        const activeYear = (yearsRes.results || []).find((y: AcademicYear) => y.is_current)
        if (activeYear) {
          setCurrentAcademicYear(activeYear)
          if (!academicYearFilter) {
            setAcademicYearFilter(activeYear.id.toString())
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
    }
  }, [academicYearFilter])

  // Fetch grades
  const fetchGrades = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: {
        page?: number
        academic_year?: string
        search?: string
        ordering?: string
      } = {
        page: currentPage,
      }

      if (academicYearFilter) {
        params.academic_year = academicYearFilter
      }
      if (search) {
        params.search = search
      }
      // Add ordering
      const orderPrefix = sortDirection === 'desc' ? '-' : ''
      params.ordering = `${orderPrefix}${sortField}`

      const response = await academicsService.getGrades(params)
      setGrades(response.results || [])
      setTotalCount(response.count || 0)
    } catch (err) {
      console.error('Failed to fetch grades:', err)
      setError('Failed to load grades. Please try again.')
      setGrades([])
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, academicYearFilter, search, sortField, sortDirection])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  // Track if initial load has happened
  const [initialLoadDone, setInitialLoadDone] = useState(false)

  useEffect(() => {
    // Fetch grades when filter changes, or on initial mount even without filter
    if (academicYearFilter || !initialLoadDone) {
      fetchGrades()
      setInitialLoadDone(true)
    }
  }, [fetchGrades, academicYearFilter, initialLoadDone])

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
  }, [academicYearFilter])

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
    if (currentAcademicYear) {
      setAcademicYearFilter(currentAcademicYear.id.toString())
    }
    setCurrentPage(1)
  }

  // Create/Update grade
  const handleSubmitGrade = async (
    data: GradeCreatePayload | GradeUpdatePayload,
    isEdit: boolean
  ) => {
    if (isEdit && selectedGrade) {
      await academicsService.updateGrade(selectedGrade.id, data)
    } else {
      await academicsService.createGrade(data as GradeCreatePayload)
    }
    fetchGrades()
    setIsModalOpen(false)
    setSelectedGrade(null)
  }

  // Delete grade
  const handleDeleteGrade = async () => {
    if (!selectedGrade) return

    setIsDeleting(true)
    try {
      await academicsService.deleteGrade(selectedGrade.id)
      toast.success('Grade deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedGrade(null)
      fetchGrades()
    } catch (err) {
      console.error('Failed to delete grade:', err)
      const errMsg = err instanceof Error ? err.message : 'Failed to delete grade. Please try again.'
      toast.error(errMsg)
    } finally {
      setIsDeleting(false)
    }
  }

  // View sections for a grade
  const handleViewSections = (grade: Grade) => {
    navigate({ to: '/admin/sections', search: { grade: grade.id } })
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize)

  // Stats
  const totalGrades = totalCount
  const activeGrades = grades.filter(g => g.is_active).length
  const totalStudents = grades.reduce((sum, g) => sum + g.student_count, 0)
  const totalSections = grades.reduce((sum, g) => sum + g.section_count, 0)

  // If allocation panel is open, show it instead of the grades list
  if (allocatingGrade) {
    return (
      <AdminLayout>
        <div className="max-w-4xl mx-auto">
          <AllocationPanel
            gradeId={allocatingGrade.id}
            gradeName={allocatingGrade.name}
            onClose={() => {
              setAllocatingGrade(null)
              fetchGrades()
            }}
          />
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Grades</h1>
            <p className="text-muted-foreground">
              Manage grade levels and class configurations
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchGrades}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh grades list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                setSelectedGrade(null)
                setIsModalOpen(true)
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Grade
            </button>
          </div>
        </div>

        {/* Stats */}
        <StatsGrid columns={4}>
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            value={totalGrades}
            label="Total Grades"
          />
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            value={activeGrades}
            label="Active Grades"
          />
          <StatsCard
            icon={Layers}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            value={totalSections}
            label="Total Sections"
          />
          <StatsCard
            icon={Users}
            iconBgColor="bg-purple-100"
            iconColor="text-purple-600"
            value={totalStudents}
            label="Total Students"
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
                placeholder="Search grades..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Academic Year Filter */}
            <select
              value={academicYearFilter}
              onChange={(e) => setAcademicYearFilter(e.target.value)}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name} {year.is_current ? '(Current)' : ''}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            {(search || (academicYearFilter && currentAcademicYear && academicYearFilter !== currentAcademicYear.id.toString())) && (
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
        <GradesTable
          grades={grades}
          isLoading={isLoading}
          onEdit={(grade) => {
            setSelectedGrade(grade)
            setIsModalOpen(true)
          }}
          onDelete={(grade) => {
            setSelectedGrade(grade)
            setIsDeleteDialogOpen(true)
          }}
          onViewSections={handleViewSections}
          onAllocate={(grade) => setAllocatingGrade(grade)}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between bg-white rounded-lg border border-border p-4">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} grades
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

        {/* Grade Modal */}
        <GradeModal
          isOpen={isModalOpen}
          grade={selectedGrade}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedGrade(null)
          }}
          onSubmit={handleSubmitGrade}
          academicYears={academicYears}
          currentAcademicYear={currentAcademicYear}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete Grade"
          message={`Are you sure you want to delete ${selectedGrade?.name}? This will also delete all sections under this grade. This action cannot be undone.`}
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteGrade}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedGrade(null)
          }}
        />
      </div>
    </AdminLayout>
  )
}
