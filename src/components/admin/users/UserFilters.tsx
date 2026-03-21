/**
 * UserFilters Component
 * Filter and search controls for the users table
 */

import { Search, X } from 'lucide-react'
import type { UserRole } from '../../../types/auth.types'
import { ROLE_DISPLAY_NAMES, USER_MANAGEMENT_ROLES } from '../../../config/permissions'

interface UserFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  roleFilter: UserRole | ''
  onRoleFilterChange: (value: UserRole | '') => void
  statusFilter: 'all' | 'active' | 'inactive'
  onStatusFilterChange: (value: 'all' | 'active' | 'inactive') => void
  onClearFilters: () => void
}

export function UserFilters({
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onClearFilters,
}: UserFiltersProps) {
  const hasActiveFilters = search || roleFilter || statusFilter !== 'all'

  return (
    <div className="bg-white rounded-lg border border-border p-4">
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search */}
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, email, or username..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
            {search && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-full transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Role Filter */}
        <div className="md:w-48">
          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value as UserRole | '')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          >
            <option value="">All Roles</option>
            <option value="super_admin">{ROLE_DISPLAY_NAMES.super_admin}</option>
            {USER_MANAGEMENT_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_DISPLAY_NAMES[role]}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="md:w-40">
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as 'all' | 'active' | 'inactive')
            }
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            Clear Filters
          </button>
        )}
      </div>
    </div>
  )
}
