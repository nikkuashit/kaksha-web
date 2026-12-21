/**
 * StudentsTable Component
 * Table displaying students with sorting and actions
 */

import { Edit, Trash2, Key, HeartPulse, Eye, ChevronUp, ChevronDown, User, GraduationCap, MapPin } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { Student } from '../../../services/api/academicsApi'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/loading-skeleton'
import { PHONE_QUERY, useMediaQuery } from '../../../hooks/useMediaQuery'
import { StudentCards } from './StudentCards'
import { studentStatusClass } from './studentStatus'

interface StudentsTableProps {
  students: Student[]
  isLoading: boolean
  /** Load failed: show an error with retry instead of an empty list */
  isError?: boolean
  onRetry?: () => void
  hasFilters?: boolean
  onClearFilters?: () => void
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
  onResetPassword: (student: Student) => void
  sortField: string
  sortDirection: 'asc' | 'desc'
  onSort: (field: string) => void
  /** Row selection (mass edit). Omit all three to show no checkboxes. */
  selectedIds?: Set<string>
  onToggleStudent?: (student: Student) => void
  onTogglePage?: (select: boolean) => void
}

export function StudentsTable({
  students,
  isLoading,
  isError,
  onRetry,
  hasFilters,
  onClearFilters,
  onEdit,
  onDelete,
  onResetPassword,
  sortField,
  sortDirection,
  onSort,
  selectedIds,
  onToggleStudent,
  onTogglePage,
}: StudentsTableProps) {
  const isPhone = useMediaQuery(PHONE_QUERY)
  const selectable = !!(selectedIds && onToggleStudent && onTogglePage)
  const allOnPage = selectable && students.length > 0 && students.every((s) => selectedIds.has(s.id))
  const someOnPage = selectable && students.some((s) => selectedIds.has(s.id))
  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) {
      return <ChevronUp className="w-4 h-4 text-muted-foreground/30" />
    }
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4 text-primary" />
    ) : (
      <ChevronDown className="w-4 h-4 text-primary" />
    )
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="p-4">
          <TableSkeleton rows={6} columns={5} />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <ErrorState title="Could not load students" onRetry={onRetry} />
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <EmptyState
          icon={GraduationCap}
          title={hasFilters ? 'No students match your filters' : 'No students yet'}
          description={hasFilters ? 'Try clearing the search or filters.' : 'Admit your first student to see them here.'}
          action={
            hasFilters && onClearFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/admin/admissions"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                Add New Student
              </Link>
            )
          }
        />
      </div>
    )
  }

  if (isPhone) {
    return <StudentCards students={students} onEdit={onEdit} onDelete={onDelete} onResetPassword={onResetPassword} selectedIds={selectedIds} onToggleStudent={onToggleStudent} />
  }

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              {selectable && (
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all students on this page"
                    checked={allOnPage}
                    ref={(el) => { if (el) {el.indeterminate = !allOnPage && someOnPage} }}
                    onChange={(e) => onTogglePage(e.target.checked)}
                  />
                </th>
              )}
              <th className="px-4 py-3 text-left w-16">
                <div className="text-sm font-semibold text-foreground">Photo</div>
              </th>
              <th
                className="px-4 py-3 text-left cursor-pointer hover:bg-muted transition-colors"
                onClick={() => onSort('admission_number')}
              >
                <div className="flex items-center gap-1 text-sm font-semibold text-foreground">
                  Admission No.
                  <SortIcon field="admission_number" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-left cursor-pointer hover:bg-muted transition-colors"
                onClick={() => onSort('first_name')}
              >
                <div className="flex items-center gap-1 text-sm font-semibold text-foreground">
                  Name
                  <SortIcon field="first_name" />
                </div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="text-sm font-semibold text-foreground">Class</div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="text-sm font-semibold text-foreground">Roll No.</div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="text-sm font-semibold text-foreground">Gender</div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="text-sm font-semibold text-foreground">Status</div>
              </th>
              <th className="px-4 py-3 text-right">
                <div className="text-sm font-semibold text-foreground">Actions</div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {students.map((student) => (
              <tr key={student.id} className={`hover:bg-muted/30 transition-colors ${selectedIds?.has(student.id) ? 'bg-primary/5' : ''}`}>
                {selectable && (
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${student.first_name} ${student.last_name}`}
                      checked={selectedIds.has(student.id)}
                      onChange={() => onToggleStudent(student)}
                    />
                  </td>
                )}
                <td className="px-4 py-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-muted flex items-center justify-center">
                    {student.current_photo?.image_url ? (
                      <img
                        src={student.current_photo.image_url}
                        alt={`${student.first_name} ${student.last_name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : student.photo ? (
                      <img
                        src={student.photo}
                        alt={`${student.first_name} ${student.last_name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm font-mono text-foreground">
                    {student.admission_number}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {student.first_name} {student.last_name}
                    </p>
                    {student.email && (
                      <p className="text-xs text-muted-foreground">{student.email}</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-foreground">
                    {student.section_name || '-'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-foreground">
                    {student.roll_number || '-'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-foreground capitalize">
                    {student.gender || '-'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${studentStatusClass(
                      student.status
                    )}`}
                  >
                    {student.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to="/admin/students/$studentId"
                      params={{ studentId: student.id }}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Details, guardians and alerts"
                    >
                      <Eye className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </Link>
                    <Link
                      to="/admin/timetable/locate"
                      search={{ student: student.id }}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Where is this student now?"
                      aria-label={`Where is ${student.first_name} ${student.last_name} now?`}
                    >
                      <MapPin className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </Link>
                    <Link
                      to="/admin/students/$studentId/health"
                      params={{ studentId: student.id }}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Health record"
                    >
                      <HeartPulse className="w-4 h-4 text-muted-foreground group-hover:text-red-600" />
                    </Link>
                    <button
                      onClick={() => onResetPassword(student)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Reset Password"
                    >
                      <Key className="w-4 h-4 text-muted-foreground group-hover:text-amber-600" />
                    </button>
                    <button
                      onClick={() => onEdit(student)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </button>
                    <button
                      onClick={() => onDelete(student)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors group"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground group-hover:text-destructive" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
