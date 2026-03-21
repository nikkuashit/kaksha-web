/**
 * GradeTypesTable Component
 * Table for displaying grade types with sorting and actions
 */

import { Edit2, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import type { GradeType, GradeCategory } from '../../../services/api/academicsApi'

// Category display labels
const CATEGORY_LABELS: Record<GradeCategory, string> = {
  pre_primary: 'Pre-Primary',
  primary: 'Primary',
  middle: 'Middle School',
  secondary: 'Secondary',
  senior_secondary: 'Senior Secondary',
}

// Category badge colors
const CATEGORY_COLORS: Record<GradeCategory, string> = {
  pre_primary: 'bg-pink-100 text-pink-700',
  primary: 'bg-blue-100 text-blue-700',
  middle: 'bg-green-100 text-green-700',
  secondary: 'bg-orange-100 text-orange-700',
  senior_secondary: 'bg-purple-100 text-purple-700',
}

interface GradeTypesTableProps {
  gradeTypes: GradeType[]
  isLoading: boolean
  onEdit: (gradeType: GradeType) => void
  onDelete: (gradeType: GradeType) => void
  sortField: string
  sortDirection: 'asc' | 'desc'
  onSort: (field: string) => void
}

export function GradeTypesTable({
  gradeTypes,
  isLoading,
  onEdit,
  onDelete,
  sortField,
  sortDirection,
  onSort,
}: GradeTypesTableProps) {
  const renderSortIcon = (field: string) => {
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
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading grade types...</p>
        </div>
      </div>
    )
  }

  if (gradeTypes.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="p-8 text-center">
          <p className="text-muted-foreground">No grade types found.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add a new grade type to get started.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              <th className="px-4 py-3 text-left">
                <button
                  onClick={() => onSort('number')}
                  className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  Number
                  {renderSortIcon('number')}
                </button>
              </th>
              <th className="px-4 py-3 text-left">
                <button
                  onClick={() => onSort('name')}
                  className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  Name
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="px-4 py-3 text-left">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Short Name
                </span>
              </th>
              <th className="px-4 py-3 text-left">
                <button
                  onClick={() => onSort('category')}
                  className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  Category
                  {renderSortIcon('category')}
                </button>
              </th>
              <th className="px-4 py-3 text-left">
                <button
                  onClick={() => onSort('display_order')}
                  className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  Order
                  {renderSortIcon('display_order')}
                </button>
              </th>
              <th className="px-4 py-3 text-left">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </span>
              </th>
              <th className="px-4 py-3 text-right">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {gradeTypes.map((gradeType) => (
              <tr
                key={gradeType.id}
                className="hover:bg-muted/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <span className="font-mono text-sm text-foreground">
                    {gradeType.number}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-foreground">
                    {gradeType.name}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-muted-foreground">
                    {gradeType.short_name || '-'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[gradeType.category]}`}
                  >
                    {CATEGORY_LABELS[gradeType.category]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-muted-foreground">
                    {gradeType.display_order}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {gradeType.is_active ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                      Inactive
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onEdit(gradeType)}
                      className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                      title="Edit grade type"
                      aria-label={`Edit ${gradeType.name}`}
                    >
                      <Edit2 className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <button
                      onClick={() => onDelete(gradeType)}
                      className="p-1.5 hover:bg-destructive/10 rounded-lg transition-colors"
                      title="Delete grade type"
                      aria-label={`Delete ${gradeType.name}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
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
