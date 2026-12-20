/**
 * Admin Students Management Page
 * Full CRUD interface for managing students with auto-generated credentials
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  StudentsTable,
  StudentFilters,
  EditStudentModal,
  ResetStudentPasswordModal,
  StudentImportWizard,
} from '../../components/admin/students'
import { DeletedStudentsDialog } from '../../components/admin/students/DeletedStudentsDialog'
import { useAuth } from '../../contexts/AuthContext'
import { ConfirmDialog, StatsCard, StatsGrid } from '../../components/shared'
import { Plus, RefreshCw, GraduationCap, Users, Upload, Trash2, History, ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BulkEditDialog, BulkEditHistory } from '../../components/admin/students/BulkEditDialog'
import { MAX_BULK_STUDENTS } from '../../services/api/bulkEditApi'
import { SavedViewsMenu } from '../../components/common/SavedViewsMenu'
import { activeFilters, useFilterUrlSync } from '../../hooks/useFilterUrlSync'
import { toast } from 'sonner'
import {
  academicsService,
  type Student,
  type Section,
  type AcademicYear,
  type StudentUpdatePayload,
} from '../../services/api/academicsApi'

const FILTER_KEYS = ['search', 'section', 'status', 'rte'] as const
type FilterSearch = Partial<Record<(typeof FILTER_KEYS)[number], string>>

export const Route = createFileRoute('/admin/students')({
  component: StudentsManager,
  // The list's filters live in the address (shareable, and what a saved view stores)
  validateSearch: (search: Record<string, unknown>): FilterSearch =>
    Object.fromEntries(FILTER_KEYS.map((k) => [k, typeof search[k] === 'string' && search[k] ? search[k] : undefined])) as FilterSearch,
})

function StudentsManager() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isSchoolAdmin = user?.role === 'school_admin' || user?.role === 'super_admin'
  const [isDeletedOpen, setIsDeletedOpen] = useState(false)
  const { t: tc } = useTranslation('common')
  // Mass edit: the ids of the selected students (kept while paging and filtering), and its two dialogs
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isBulkOpen, setIsBulkOpen] = useState(false)
  const [isBulkHistoryOpen, setIsBulkHistoryOpen] = useState(false)

  // State
  const [students, setStudents] = useState<Student[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  // Kept in the address too (`?search=`, `?status=`...): the global search, shared links and saved views all use it
  const [search, setSearch] = useState('')
  const [sectionFilter, setSectionFilter] = useState<string | ''>('')
  const [statusFilter, setStatusFilter] = useState('')
  const [rteFilter, setRteFilter] = useState('')
  const filterValues = { search, section: sectionFilter, status: statusFilter, rte: rteFilter }
  const applyFilters = (next: Record<(typeof FILTER_KEYS)[number], string>) => {
    setSearch(next.search ?? '')
    setSectionFilter(next.section ?? '')
    setStatusFilter(next.status ?? '')
    setRteFilter(next.rte ?? '')
    setCurrentPage(1)
  }
  useFilterUrlSync(FILTER_KEYS, filterValues, applyFilters)

  // Sorting
  const [sortField, setSortField] = useState<string>('first_name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch reference data (sections and academic years)
  const fetchReferenceData = useCallback(async () => {
    try {
      const [sectionsRes, yearsRes] = await Promise.all([
        academicsService.getSections({ is_active: true }),
        academicsService.getAcademicYears({ is_active: true }),
      ])
      setSections(sectionsRes.results || [])
      setAcademicYears(yearsRes.results || [])

      // Get current academic year
      try {
        const currentYear = await academicsService.getCurrentAcademicYear()
        setCurrentAcademicYear(currentYear)
      } catch {
        // Use first active year if current endpoint fails
        const activeYear = (yearsRes.results || []).find((y: AcademicYear) => y.is_current)
        if (activeYear) {
          setCurrentAcademicYear(activeYear)
        }
      }
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
    }
  }, [])

  // Fetch students
  const fetchStudents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: {
        page?: number
        current_section?: string
        status?: string
        search?: string
        rte?: string
      } = {
        page: currentPage,
      }

      if (sectionFilter) {
        params.current_section = sectionFilter
      }
      if (statusFilter) {
        params.status = statusFilter
      }
      if (search) {
        params.search = search
      }
      if (rteFilter) {
        params.rte = 'true'
      }

      const response = await academicsService.getStudents(params)
      setStudents(response.results || [])
      setTotalCount(response.count || 0)
    } catch (err) {
      console.error('Failed to fetch students:', err)
      setError('Failed to load students. Please try again.')
      setStudents([])
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, sectionFilter, statusFilter, search, rteFilter])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  useEffect(() => {
    fetchStudents()
  }, [fetchStudents])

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
  }, [sectionFilter, statusFilter])

  // Update selectedStudent when students list is refreshed (e.g., after photo upload)
  useEffect(() => {
    if (selectedStudent && students.length > 0) {
      const updatedStudent = students.find(s => s.id === selectedStudent.id)
      if (updatedStudent && updatedStudent !== selectedStudent) {
        setSelectedStudent(updatedStudent)
      }
    }
  }, [students, selectedStudent])

  // Sort students client-side
  const sortedStudents = useMemo(() => {
    const sorted = [...students].sort((a, b) => {
      let aVal: string | number | undefined
      let bVal: string | number | undefined

      switch (sortField) {
        case 'admission_number':
          aVal = a.admission_number.toLowerCase()
          bVal = b.admission_number.toLowerCase()
          break
        case 'first_name':
          aVal = `${a.first_name} ${a.last_name}`.toLowerCase()
          bVal = `${b.first_name} ${b.last_name}`.toLowerCase()
          break
        default:
          return 0
      }

      if (aVal === undefined || bVal === undefined) {return 0}
      if (aVal < bVal) {return sortDirection === 'asc' ? -1 : 1}
      if (aVal > bVal) {return sortDirection === 'asc' ? 1 : -1}
      return 0
    })
    return sorted
  }, [students, sortField, sortDirection])

  // Handle sort
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const toggleStudent = (student: Student) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(student.id)) {
        next.delete(student.id)
      } else if (next.size >= MAX_BULK_STUDENTS) {
        toast.error(tc('bulkEdit.limit', { max: MAX_BULK_STUDENTS }))
      } else {
        next.add(student.id)
      }
      return next
    })
  }

  const togglePage = (select: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const s of students) {
        if (!select) {
          next.delete(s.id)
        } else if (next.size < MAX_BULK_STUDENTS) {
          next.add(s.id)
        } else {
          toast.error(tc('bulkEdit.limit', { max: MAX_BULK_STUDENTS }))
          break
        }
      }
      return next
    })
  }

  const handleClearFilters = () => {
    setSearch('')
    setSectionFilter('')
    setStatusFilter('')
    setRteFilter('')
    setCurrentPage(1)
  }

  // Update student
  const handleUpdateStudent = async (id: string, data: StudentUpdatePayload) => {
    const result = await academicsService.updateStudent(id, data)
    fetchStudents()
    setIsEditModalOpen(false)
    setSelectedStudent(null)
    return result
  }

  // Delete student
  const handleDeleteStudent = async () => {
    if (!selectedStudent) {return}

    setIsDeleting(true)
    try {
      await academicsService.deleteStudent(selectedStudent.id)
      setIsDeleteDialogOpen(false)
      setSelectedStudent(null)
      fetchStudents()
    } catch (err) {
      console.error('Failed to delete student:', err)
      toast.error('Failed to delete student. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Reset password
  const handleResetPassword = async (studentId: string) => {
    const result = await academicsService.resetStudentPassword(studentId)
    return { username: result.username, password: result.password }
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize)

  // Stats
  const activeStudents = students.filter(s => s.status === 'active').length
  const inactiveStudents = students.filter(s => s.status === 'inactive').length

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Students</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Manage student records and accounts
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchStudents}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
              aria-label="Refresh students list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <SavedViewsMenu screen="students" current={activeFilters(FILTER_KEYS, filterValues)}
              onApply={(p) => applyFilters({ search: p.search ?? '', section: p.section ?? '', status: p.status ?? '', rte: p.rte ?? '' })} />
            {isSchoolAdmin && (
              <button
                onClick={() => setIsBulkHistoryOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 border border-border font-medium rounded-lg hover:bg-muted transition-colors"
              >
                <History className="w-5 h-5" />
                {tc('bulkEdit.recent')}
              </button>
            )}
            {isSchoolAdmin && (
              <button
                onClick={() => setIsDeletedOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 border border-border font-medium rounded-lg hover:bg-muted transition-colors"
              >
                <Trash2 className="w-5 h-5" />
                Deleted students
              </button>
            )}
            <button
              onClick={() => setIsImportOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 border border-border font-medium rounded-lg hover:bg-muted transition-colors"
            >
              <Upload className="w-5 h-5" />
              Import students
            </button>
            <button
              onClick={() => navigate({ to: '/admin/admissions' })}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Student
            </button>
          </div>
        </div>

        {/* Stats */}
        <StatsGrid columns={4}>
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            value={totalCount}
            label="Total Students"
          />
          <StatsCard
            icon={Users}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            value={activeStudents}
            label="Active"
          />
          <StatsCard
            icon={Users}
            iconBgColor="bg-gray-100"
            iconColor="text-gray-600"
            value={inactiveStudents}
            label="Inactive"
          />
          <StatsCard
            icon={GraduationCap}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            value={sections.length}
            label="Sections"
          />
        </StatsGrid>

        {/* Filters */}
        <StudentFilters
          search={search}
          onSearchChange={setSearch}
          sectionFilter={sectionFilter}
          onSectionFilterChange={setSectionFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onClearFilters={handleClearFilters}
          rteFilter={rteFilter === 'true'}
          onRteFilterChange={isSchoolAdmin ? (on) => { setRteFilter(on ? 'true' : ''); setCurrentPage(1) } : undefined}
          sections={sections}
          academicYears={academicYears}
        />

        {/* Mass edit bar: shown while students are selected */}
        {isSchoolAdmin && selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3" role="region" aria-label={tc('bulkEdit.button')}>
            <span className="text-sm font-medium" aria-live="polite" data-testid="bulk-selected">{tc('bulkEdit.selected', { count: selectedIds.size })}</span>
            <button onClick={() => setIsBulkOpen(true)} className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90">
              <ListChecks className="w-4 h-4" />
              {tc('bulkEdit.button')}
            </button>
            <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted">
              {tc('bulkEdit.clear')}
            </button>
          </div>
        )}

        {/* Table */}
        <StudentsTable
          students={sortedStudents}
          isLoading={isLoading}
          isError={!!error}
          onRetry={fetchStudents}
          hasFilters={Boolean(search || sectionFilter || statusFilter || rteFilter)}
          onClearFilters={handleClearFilters}
          onEdit={(student) => {
            setSelectedStudent(student)
            setIsEditModalOpen(true)
          }}
          onDelete={(student) => {
            setSelectedStudent(student)
            setIsDeleteDialogOpen(true)
          }}
          onResetPassword={(student) => {
            setSelectedStudent(student)
            setIsResetPasswordModalOpen(true)
          }}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          selectedIds={isSchoolAdmin ? selectedIds : undefined}
          onToggleStudent={isSchoolAdmin ? toggleStudent : undefined}
          onTogglePage={isSchoolAdmin ? togglePage : undefined}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between bg-white rounded-lg border border-border p-4">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} students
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

        {/* Edit Student Modal */}
        <EditStudentModal
          isOpen={isEditModalOpen}
          student={selectedStudent}
          onClose={() => {
            setIsEditModalOpen(false)
            setSelectedStudent(null)
          }}
          onSubmit={handleUpdateStudent}
          sections={sections}
          academicYears={academicYears}
          onPhotoUploaded={fetchStudents}
        />

        <DeletedStudentsDialog
          open={isDeletedOpen}
          onClose={() => setIsDeletedOpen(false)}
          onRestored={fetchStudents}
        />

        {isSchoolAdmin && (
          <>
            <BulkEditDialog
              open={isBulkOpen}
              onClose={() => setIsBulkOpen(false)}
              studentIds={Array.from(selectedIds)}
              sections={sections}
              onChanged={() => { setSelectedIds(new Set()); void fetchStudents() }}
            />
            <BulkEditHistory open={isBulkHistoryOpen} onClose={() => setIsBulkHistoryOpen(false)} onChanged={() => void fetchStudents()} />
          </>
        )}

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete Student"
          message={`Delete ${selectedStudent?.first_name} ${selectedStudent?.last_name}? The student is hidden and their parents lose access. Fees, attendance and marks are kept, and an admin can restore the student from Deleted students.`}
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteStudent}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedStudent(null)
          }}
        />

        {/* Reset Password Modal */}
        <ResetStudentPasswordModal
          isOpen={isResetPasswordModalOpen}
          student={selectedStudent}
          onClose={() => {
            setIsResetPasswordModalOpen(false)
            setSelectedStudent(null)
          }}
          onReset={handleResetPassword}
        />
      </div>
    <StudentImportWizard isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} onImported={fetchStudents} />
    </AdminLayout>
  )
}
