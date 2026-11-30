/**
 * GradesTable Component
 * Displays grades in a table format with actions
 */

import { Edit, Trash2, Layers, Users, BookOpen, ChevronUp, ChevronDown, UserPlus } from 'lucide-react'
import { type Grade } from '../../../services/api/academicsApi'

interface GradesTableProps {
  grades: Grade[]
  isLoading: boolean
  onEdit: (grade: Grade) => void
  onDelete: (grade: Grade) => void
  onViewSections?: (grade: Grade) => void
  onAllocate?: (grade: Grade) => void
  sortField: string
  sortDirection: 'asc' | 'desc'
  onSort: (field: string) => void
}

export function GradesTable({
  grades,
  isLoading,
  onEdit,
  onDelete,
  onViewSections,
  onAllocate,
  sortField,
  sortDirection,
  onSort,
}: GradesTableProps) {
  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return null
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4 inline ml-1" />
    ) : (
      <ChevronDown className="w-4 h-4 inline ml-1" />
    )
  }

  const SortableHeader = ({
    field,
    children,
  }: {
    field: string
    children: React.ReactNode
  }) => (
    <th
      onClick={() => onSort(field)}
      className="px-4 py-3.5 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/50 select-none"
    >
      {children}
      <SortIcon field={field} />
    </th>
  )

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="animate-pulse">
          <div className="h-14 bg-muted/30" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 border-t border-border bg-muted/10" />
          ))}
        </div>
      </div>
    )
  }

  if (grades.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-8 text-center">
        <Layers className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No grades found</h3>
        <p className="text-sm text-muted-foreground">
          Get started by creating a new grade.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/30 border-b border-border">
            <tr>
              <SortableHeader field="number">Grade</SortableHeader>
              <th className="px-4 py-3.5 text-left text-sm font-semibold text-foreground">
                Name
              </th>
              <th className="px-4 py-3.5 text-left text-sm font-semibold text-foreground">
                Academic Year
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Sections
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Students
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Subjects
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Capacity
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Status
              </th>
              <th className="px-4 py-3.5 text-right text-sm font-semibold text-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {grades.map((grade) => (
              <tr key={grade.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="text-lg font-bold text-primary">
                        {grade.number}
                      </span>
                    </div>
                    <span className="font-medium text-foreground">
                      Class {grade.number}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className="text-sm text-foreground">{grade.name}</span>
                  {grade.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">
                      {grade.description}
                    </p>
                  )}
                </td>
                <td className="px-4 py-4">
                  <span className="text-sm text-muted-foreground">
                    {grade.academic_year_name}
                  </span>
                </td>
                <td className="px-4 py-4 text-center">
                  <button
                    onClick={() => onViewSections?.(grade)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                    title="View sections"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="text-sm font-medium">{grade.section_count}</span>
                  </button>
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Users className="w-3.5 h-3.5" />
                    <span className="text-sm">{grade.student_count}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="text-sm">{grade.subject_count}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="text-sm">
                    <span className="text-muted-foreground">{grade.total_capacity}</span>
                    {grade.capacity_utilization > 0 && (
                      <div
                        className={`text-xs mt-0.5 ${
                          grade.capacity_utilization >= 90
                            ? 'text-red-600'
                            : grade.capacity_utilization >= 70
                              ? 'text-amber-600'
                              : 'text-green-600'
                        }`}
                      >
                        {grade.capacity_utilization.toFixed(0)}% filled
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      grade.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {grade.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    {onAllocate && (
                      <button
                        onClick={() => onAllocate(grade)}
                        className="p-2 text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Allocate students to sections"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onEdit(grade)}
                      className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      title="Edit grade"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(grade)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      title="Delete grade"
                    >
                      <Trash2 className="w-4 h-4" />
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
