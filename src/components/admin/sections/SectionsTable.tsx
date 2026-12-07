/**
 * SectionsTable Component
 * Displays sections in a table format with actions
 */

import { EmergencyListButtons } from '../../health/EmergencyListButtons'
import { Edit, Trash2, Layers, Users, ChevronUp, ChevronDown, User, Eye } from 'lucide-react'
import { type Section } from '../../../services/api/academicsApi'

interface SectionsTableProps {
  sections: Section[]
  isLoading: boolean
  onView: (section: Section) => void
  onEdit: (section: Section) => void
  onDelete: (section: Section) => void
  sortField: string
  sortDirection: 'asc' | 'desc'
  onSort: (field: string) => void
}

export function SectionsTable({
  sections,
  isLoading,
  onView,
  onEdit,
  onDelete,
  sortField,
  sortDirection,
  onSort,
}: SectionsTableProps) {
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

  if (sections.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-8 text-center">
        <Layers className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No sections found</h3>
        <p className="text-sm text-muted-foreground">
          Get started by creating a new section.
        </p>
      </div>
    )
  }

  const getCapacityStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'text-green-600'
      case 'full':
        return 'text-amber-600'
      case 'over_capacity':
        return 'text-red-600'
      default:
        return 'text-muted-foreground'
    }
  }

  const getCapacityStatusLabel = (status: string) => {
    switch (status) {
      case 'available':
        return 'Available'
      case 'full':
        return 'Full'
      case 'over_capacity':
        return 'Over Capacity'
      default:
        return status
    }
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/30 border-b border-border">
            <tr>
              <SortableHeader field="full_name">Section</SortableHeader>
              <SortableHeader field="grade_number">Grade</SortableHeader>
              <th className="px-4 py-3.5 text-left text-sm font-semibold text-foreground">
                Class Teacher
              </th>
              <th className="px-4 py-3.5 text-left text-sm font-semibold text-foreground">
                Room Layout
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-foreground">
                Students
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
            {sections.map((section) => (
              <tr key={section.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <span className="text-lg font-bold text-blue-600">
                        {section.name}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-foreground">
                        {section.full_name}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {section.academic_year_name}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">
                        {section.grade_number}
                      </span>
                    </div>
                    <span className="text-sm text-foreground">{section.grade_name}</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  {section.class_teacher_info ? (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-gray-600" />
                      </div>
                      <div>
                        <span className="text-sm text-foreground">
                          {section.class_teacher_info.full_name}
                        </span>
                        {section.class_teacher_info.email && (
                          <p className="text-xs text-muted-foreground">
                            {section.class_teacher_info.email}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground italic">
                      Not assigned
                    </span>
                  )}
                </td>
                <td className="px-4 py-4">
                  {section.room_layout_info ? (
                    <div>
                      <span className="text-sm text-foreground">
                        {section.room_layout_info.name}
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {section.room_layout_info.rows}×{section.room_layout_info.columns}, {section.room_layout_info.total_seats} seats
                      </p>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground italic">-</span>
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Users className="w-3.5 h-3.5" />
                    <span className="text-sm font-medium">{section.student_count}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="text-sm">
                    {section.capacity !== null ? (
                      <>
                        <span className="text-foreground font-medium">{section.capacity}</span>
                        {section.capacity_utilization > 0 && (
                          <div
                            className={`text-xs mt-0.5 ${
                              section.capacity_utilization >= 100
                                ? 'text-red-600'
                                : section.capacity_utilization >= 80
                                  ? 'text-amber-600'
                                  : 'text-green-600'
                            }`}
                          >
                            {section.capacity_utilization.toFixed(0)}% utilized
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground text-xs">No layout</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      section.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {section.is_active ? 'Active' : 'Inactive'}
                  </span>
                  {section.is_active && (
                    <div className={`text-xs mt-1 ${getCapacityStatusColor(section.capacity_status)}`}>
                      {getCapacityStatusLabel(section.capacity_status)}
                    </div>
                  )}
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <EmergencyListButtons sectionId={section.id} />
                    <button
                      onClick={() => onView(section)}
                      className="p-2 text-muted-foreground hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="View section details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onEdit(section)}
                      className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      title="Edit section"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(section)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      title="Delete section"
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
