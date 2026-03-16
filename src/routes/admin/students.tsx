/**
 * Admin Students Management Page
 * Full CRUD interface for managing students with auto-generated credentials
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  StudentsTable,
  StudentFilters,
  CreateStudentModal,
  ResetStudentPasswordModal,
} from '../../components/admin/students'
import { ConfirmDialog } from '../../components/admin/users'
import { Plus, RefreshCw, GraduationCap, Users } from 'lucide-react'
import {
  academicsService,
  type Student,
  type Class,
  type AcademicYear,
  type StudentCreatePayload,
} from '../../services/api/academicsApi'

export const Route = createFileRoute('/admin/students')({
  component: StudentsManager,
})

function StudentsManager() {
  // State
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState<number | ''>('')
  const [statusFilter, setStatusFilter] = useState('')

  // Sorting
  const [sortField, setSortField] = useState<string>('first_name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch reference data (classes and academic years)
  const fetchReferenceData = useCallback(async () => {
    try {
      const [classesRes, yearsRes] = await Promise.all([
        academicsService.getClasses({ is_active: true }),
        academicsService.getAcademicYears({ is_active: true }),
      ])
      setClasses(classesRes.results || [])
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
        current_class?: number
        status?: string
        search?: string
      } = {
        page: currentPage,
      }

      if (classFilter) {
        params.current_class = classFilter
      }
      if (statusFilter) {
        params.status = statusFilter
      }
      if (search) {
        params.search = search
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
  }, [currentPage, classFilter, statusFilter, search])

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
  }, [classFilter, statusFilter])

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

  // Clear filters
  const handleClearFilters = () => {
    setSearch('')
    setClassFilter('')
    setStatusFilter('')
    setCurrentPage(1)
  }

  // Create student
  const handleCreateStudent = async (data: StudentCreatePayload) => {
    const result = await academicsService.createStudent(data)
    fetchStudents()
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
    } finally {
      setIsDeleting(false)
    }
  }

  // Reset password
  const handleResetPassword = async (studentId: number) => {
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
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Students</h1>
            <p className="text-muted-foreground">
              Manage student records and accounts
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchStudents}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Student
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <GraduationCap className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalCount}</p>
                <p className="text-sm text-muted-foreground">Total Students</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{activeStudents}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Users className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{inactiveStudents}</p>
                <p className="text-sm text-muted-foreground">Inactive</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{classes.length}</p>
                <p className="text-sm text-muted-foreground">Classes</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <StudentFilters
          search={search}
          onSearchChange={setSearch}
          classFilter={classFilter}
          onClassFilterChange={setClassFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onClearFilters={handleClearFilters}
          classes={classes}
          academicYears={academicYears}
        />

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Table */}
        <StudentsTable
          students={sortedStudents}
          isLoading={isLoading}
          onEdit={(student) => {
            // TODO: Implement edit modal
            console.log('Edit student:', student)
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
                          ? 'bg-primary text-white'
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

        {/* Create Student Modal */}
        <CreateStudentModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateStudent}
          classes={classes}
          academicYears={academicYears}
          currentAcademicYear={currentAcademicYear || undefined}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete Student"
          message={`Are you sure you want to delete ${selectedStudent?.first_name} ${selectedStudent?.last_name}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteStudent}
          onCancel={() => {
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
    </AdminLayout>
  )
}
