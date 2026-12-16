/**
 * Admin Sections Management Page
 * Full CRUD interface for managing sections within grades
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { SectionsTable, SectionModal } from '../../components/admin/sections'
import { ConfirmDialog, StatsCard, StatsGrid } from '../../components/shared'
import { Plus, RefreshCw, Layers, Users, GraduationCap, Search, X, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import {
  academicsService,
  type Section,
  type Grade,
  type AcademicYear,
  type SectionCreatePayload,
  type SectionUpdatePayload,
} from '../../services/api/academicsApi'

// Define search params type
interface SectionsSearchParams {
  grade?: string
}

export const Route = createFileRoute('/admin/sections')({
  component: SectionsManager,
  validateSearch: (search: Record<string, unknown>): SectionsSearchParams => {
    return {
      grade: typeof search.grade === 'string' ? search.grade : undefined,
    }
  },
})

function SectionsManager() {
  const navigate = useNavigate()
  const { grade: gradeFilter } = Route.useSearch()

  // State
  const [sections, setSections] = useState<Section[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | null>(null)
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [academicYearFilter, setAcademicYearFilter] = useState<string>('')
  const [gradeFilterState, setGradeFilterState] = useState<string>(gradeFilter || '')

  // Sorting
  const [sortField, setSortField] = useState<string>('full_name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedSection, setSelectedSection] = useState<Section | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch reference data (academic years and grades)
  const fetchReferenceData = useCallback(async () => {
    try {
      const yearsRes = await academicsService.getAcademicYears({ is_active: true })
      setAcademicYears(yearsRes.results || [])

      // Get current academic year
      let currentYear: AcademicYear | null = null
      try {
        currentYear = await academicsService.getCurrentAcademicYear()
        setCurrentAcademicYear(currentYear)
        if (!academicYearFilter) {
          setAcademicYearFilter(currentYear.id.toString())
        }
      } catch {
        const activeYear = (yearsRes.results || []).find((y: AcademicYear) => y.is_current)
        if (activeYear) {
          currentYear = activeYear
          setCurrentAcademicYear(activeYear)
          if (!academicYearFilter) {
            setAcademicYearFilter(activeYear.id.toString())
          }
        }
      }

      // Fetch grades for the current academic year
      if (currentYear) {
        const gradesRes = await academicsService.getGrades({
          academic_year: currentYear.id.toString(),
          ordering: 'number'
        })
        setGrades(gradesRes.results || [])

        // Set selected grade if gradeFilter is provided
        if (gradeFilter) {
          const grade = gradesRes.results?.find((g: Grade) => g.id === gradeFilter)
          if (grade) {
            setSelectedGrade(grade)
            setGradeFilterState(gradeFilter)
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
    }
  }, [academicYearFilter, gradeFilter])

  // Fetch grades when academic year changes
  const fetchGrades = useCallback(async () => {
    if (!academicYearFilter) return
    try {
      const gradesRes = await academicsService.getGrades({
        academic_year: academicYearFilter,
        ordering: 'number'
      })
      setGrades(gradesRes.results || [])
    } catch (err) {
      console.error('Failed to fetch grades:', err)
    }
  }, [academicYearFilter])

  // Fetch sections
  const fetchSections = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: {
        page?: number
        grade?: string
        academic_year?: string
        search?: string
        ordering?: string
      } = {
        page: currentPage,
      }

      if (gradeFilterState) {
        params.grade = gradeFilterState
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

      const response = await academicsService.getSections(params)
      setSections(response.results || [])
      setTotalCount(response.count || 0)
    } catch (err) {
      console.error('Failed to fetch sections:', err)
      setError('Failed to load sections. Please try again.')
      setSections([])
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, gradeFilterState, academicYearFilter, search, sortField, sortDirection])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  // Track if initial load has happened
  const [initialLoadDone, setInitialLoadDone] = useState(false)

  useEffect(() => {
    if (academicYearFilter) {
      fetchGrades()
    }
  }, [fetchGrades, academicYearFilter])

  useEffect(() => {
    // Fetch sections when filter changes, or on initial mount even without filter
    if (academicYearFilter || !initialLoadDone) {
      fetchSections()
      setInitialLoadDone(true)
    }
  }, [fetchSections, academicYearFilter, initialLoadDone])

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
  }, [gradeFilterState, academicYearFilter])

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
    setGradeFilterState('')
    setSelectedGrade(null)
    if (currentAcademicYear) {
      setAcademicYearFilter(currentAcademicYear.id.toString())
    }
    setCurrentPage(1)
    // Clear URL parameter
    navigate({ to: '/admin/sections', search: {} })
  }

  // Create/Update section
  const handleSubmitSection = async (
    data: SectionCreatePayload | SectionUpdatePayload,
    isEdit: boolean
  ) => {
    if (isEdit && selectedSection) {
      await academicsService.updateSection(selectedSection.id, data)
    } else {
      await academicsService.createSection(data as SectionCreatePayload)
    }
    fetchSections()
    setIsModalOpen(false)
    setSelectedSection(null)
  }

  // Delete section
  const handleDeleteSection = async () => {
    if (!selectedSection) return

    setIsDeleting(true)
    try {
      await academicsService.deleteSection(selectedSection.id)
      toast.success('Section deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedSection(null)
      fetchSections()
    } catch (err) {
      console.error('Failed to delete section:', err)
      const errMsg = err instanceof Error ? err.message : 'Failed to delete section. Please try again.'
      toast.error(errMsg)
    } finally {
      setIsDeleting(false)
    }
  }

  // Go back to grades
  const handleBackToGrades = () => {
    navigate({ to: '/admin/grades' })
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize)

  // Stats
  const totalSections = totalCount
  const activeSections = sections.filter(s => s.is_active).length
  const totalStudents = sections.reduce((sum, s) => sum + s.student_count, 0)
  const totalCapacity = sections.reduce((sum, s) => sum + (s.capacity ?? 0), 0)
  const avgUtilization = sections.length > 0
    ? sections.reduce((sum, s) => sum + s.capacity_utilization, 0) / sections.length
    : 0

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            {selectedGrade && (
              <button
                onClick={handleBackToGrades}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                title="Back to Grades"
              >
                <ArrowLeft className="w-5 h-5 text-muted-foreground" />
              </button>
            )}
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {selectedGrade ? `${selectedGrade.name} Sections` : 'Sections'}
              </h1>
              <p className="text-muted-foreground">
                {selectedGrade
                  ? `Manage sections for ${selectedGrade.name}`
                  : 'Manage class sections across all grades'
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchSections}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh sections list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                setSelectedSection(null)
                setIsModalOpen(true)
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Section
            </button>
          </div>
        </div>

        {/* Stats */}
        <StatsGrid columns={4}>
          <StatsCard
            icon={Layers}
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            value={totalSections}
            label="Total Sections"
          />
          <StatsCard
            icon={Layers}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            value={activeSections}
            label="Active Sections"
          />
          <StatsCard
            icon={Users}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            value={totalStudents}
            label="Total Students"
          />
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-purple-100"
            iconColor="text-purple-600"
            value={`${avgUtilization.toFixed(0)}%`}
            label="Avg. Utilization"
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
                placeholder="Search sections..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Academic Year Filter */}
            <select
              value={academicYearFilter}
              onChange={(e) => {
                setAcademicYearFilter(e.target.value)
                setGradeFilterState('')
                setSelectedGrade(null)
              }}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name} {year.is_current ? '(Current)' : ''}
                </option>
              ))}
            </select>

            {/* Grade Filter */}
            <select
              value={gradeFilterState}
              onChange={(e) => {
                setGradeFilterState(e.target.value)
                const grade = grades.find(g => g.id === e.target.value)
                setSelectedGrade(grade || null)
              }}
              disabled={!academicYearFilter}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-muted disabled:cursor-not-allowed"
            >
              <option value="">All Grades</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.name} (Class {grade.number})
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            {(search || gradeFilterState || (academicYearFilter && currentAcademicYear && academicYearFilter !== currentAcademicYear.id.toString())) && (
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
        <SectionsTable
          sections={sections}
          isLoading={isLoading}
          onView={(section) => {
            navigate({ to: '/admin/sections/$sectionId', params: { sectionId: section.id }, search: { tab: 'seating' } })
          }}
          onEdit={(section) => {
            setSelectedSection(section)
            setIsModalOpen(true)
          }}
          onDelete={(section) => {
            setSelectedSection(section)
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
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} sections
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

        {/* Section Modal */}
        <SectionModal
          isOpen={isModalOpen}
          section={selectedSection}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedSection(null)
          }}
          onSubmit={handleSubmitSection}
          grades={grades}
          academicYears={academicYears}
          currentAcademicYear={currentAcademicYear}
          preselectedGradeId={gradeFilterState}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete Section"
          message={`Are you sure you want to delete ${selectedSection?.full_name}? This will remove all student assignments to this section. This action cannot be undone.`}
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteSection}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedSection(null)
          }}
        />
      </div>
    </AdminLayout>
  )
}
