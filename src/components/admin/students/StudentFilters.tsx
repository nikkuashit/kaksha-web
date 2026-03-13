/**
 * StudentFilters Component
 * Filter controls for students list
 */

import { Search, X } from 'lucide-react'
import type { Class, AcademicYear } from '../../../services/api/academicsApi'

interface StudentFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  classFilter: number | ''
  onClassFilterChange: (value: number | '') => void
  statusFilter: string
  onStatusFilterChange: (value: string) => void
  onClearFilters: () => void
  classes: Class[]
  academicYears: AcademicYear[]
}

export function StudentFilters({
  search,
  onSearchChange,
  classFilter,
  onClassFilterChange,
  statusFilter,
  onStatusFilterChange,
  onClearFilters,
  classes,
}: StudentFiltersProps) {
  const hasFilters = search || classFilter || statusFilter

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

        {/* Class Filter */}
        <select
          value={classFilter}
          onChange={(e) => onClassFilterChange(e.target.value ? Number(e.target.value) : '')}
          className="px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all min-w-[150px]"
        >
          <option value="">All Classes</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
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
