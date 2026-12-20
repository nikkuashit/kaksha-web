/**
 * StudentFilters Component
 * Filter controls for students list
 */

import { Search, X } from 'lucide-react'
import type { Section, AcademicYear } from '../../../services/api/academicsApi'

interface StudentFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  sectionFilter: string
  onSectionFilterChange: (value: string) => void
  statusFilter: string
  onStatusFilterChange: (value: string) => void
  onClearFilters: () => void
  /** RTE admissions only: shown to roles that may see RTE status (admin, office). */
  rteFilter?: boolean
  onRteFilterChange?: (value: boolean) => void
  sections: Section[]
  academicYears: AcademicYear[]
}

export function StudentFilters({
  search,
  onSearchChange,
  sectionFilter,
  onSectionFilterChange,
  statusFilter,
  onStatusFilterChange,
  onClearFilters,
  rteFilter,
  onRteFilterChange,
  sections,
}: StudentFiltersProps) {
  const hasFilters = search || sectionFilter || statusFilter || rteFilter

  return (
    <div className="bg-white rounded-lg border border-border p-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, admission no, roll no..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          />
        </div>

        {/* Section Filter */}
        <select
          value={sectionFilter}
          onChange={(e) => onSectionFilterChange(e.target.value)}
          className="px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all min-w-[150px]"
        >
          <option value="">All Sections</option>
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.full_name}
            </option>
          ))}
        </select>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all min-w-[150px]"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="graduated">Graduated</option>
          <option value="transferred">Transferred</option>
        </select>

        {onRteFilterChange && (
          <label className="flex items-center gap-2 whitespace-nowrap text-sm">
            <input type="checkbox" checked={!!rteFilter} onChange={(e) => onRteFilterChange(e.target.checked)} />
            RTE admissions only
          </label>
        )}

        {/* Clear Filters */}
        {hasFilters && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
