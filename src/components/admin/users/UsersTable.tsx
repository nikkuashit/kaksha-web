/**
 * UsersTable Component
 * Displays users in a table with sorting, filtering, and actions
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import {
  MoreHorizontal,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Key,
  History,
  ChevronUp,
  ChevronDown,
  Loader2,
} from 'lucide-react'
import type { UserProfile, UserRole } from '../../../types/auth.types'
import { ROLE_DISPLAY_NAMES } from '../../../config/permissions'

interface UsersTableProps {
  users: UserProfile[]
  isLoading?: boolean
  onEdit: (user: UserProfile) => void
  onDelete: (user: UserProfile) => void
  onToggleActive: (user: UserProfile) => void
  onResetPassword: (user: UserProfile) => void
  onSignInHistory?: (user: UserProfile) => void
  sortField?: string
  sortDirection?: 'asc' | 'desc'
  onSort?: (field: string) => void
}

export function UsersTable({
  users,
  isLoading,
  onEdit,
  onDelete,
  onToggleActive,
  onResetPassword,
  onSignInHistory,
  sortField,
  sortDirection,
  onSort,
}: UsersTableProps) {
  const [openMenuId, setOpenMenuId] = useState<number | null>(null)

  const handleSort = (field: string) => {
    if (onSort) {
      onSort(field)
    }
  }

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) {return null}
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    )
  }

  const getRoleBadgeColor = (role: UserRole) => {
    const colors: Record<UserRole, string> = {
      super_admin: 'bg-purple-100 text-purple-800',
      group_admin: 'bg-indigo-100 text-indigo-800',
      platform_staff: 'bg-fuchsia-100 text-fuchsia-800',
      school_admin: 'bg-blue-100 text-blue-800',
      school_staff: 'bg-green-100 text-green-800',
      counsellor: 'bg-teal-100 text-teal-800',
      clerk: 'bg-slate-100 text-slate-800',
      accountant: 'bg-amber-100 text-amber-800',
      nurse: 'bg-rose-100 text-rose-800',
      parent: 'bg-orange-100 text-orange-800',
      student: 'bg-cyan-100 text-cyan-800',
    }
    return colors[role] || 'bg-gray-100 text-gray-800'
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-border p-12">
        <div className="flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Loading users...</span>
        </div>
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-border p-12 text-center">
        <p className="text-muted-foreground">No users found.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th
                className="px-4 py-3 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                onClick={() => handleSort('username')}
              >
                <div className="flex items-center gap-1">
                  User
                  <SortIcon field="username" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                onClick={() => handleSort('email')}
              >
                <div className="flex items-center gap-1">
                  Email
                  <SortIcon field="email" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                onClick={() => handleSort('role')}
              >
                <div className="flex items-center gap-1">
                  Role
                  <SortIcon field="role" />
                </div>
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                Status
              </th>
              <th
                className="px-4 py-3 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                onClick={() => handleSort('date_joined')}
              >
                <div className="flex items-center gap-1">
                  Joined
                  <SortIcon field="date_joined" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-left text-sm font-semibold text-foreground cursor-pointer hover:bg-muted/80"
                onClick={() => handleSort('last_login')}
              >
                <div className="flex items-center gap-1">
                  Last Login
                  <SortIcon field="last_login" />
                </div>
              </th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((user) => (
              <tr key={user.pk} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.username}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium text-primary">
                          {user.first_name?.[0] || user.username[0]}
                          {user.last_name?.[0] || ''}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {user.first_name && user.last_name
                          ? `${user.first_name} ${user.last_name}`
                          : user.username}
                      </p>
                      <p className="text-sm text-muted-foreground">@{user.username}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{user.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(
                      user.role || (user.is_superuser ? 'super_admin' : user.is_staff ? 'school_admin' : 'student')
                    )}`}
                  >
                    {user.role
                      ? ROLE_DISPLAY_NAMES[user.role]
                      : user.is_superuser
                        ? 'Super Admin'
                        : user.is_staff
                          ? 'School Admin'
                          : 'Student'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      user.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {user.date_joined
                    ? new Date(user.date_joined).toLocaleDateString(intlLocale())
                    : 'N/A'}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {user.last_login
                    ? new Date(user.last_login).toLocaleString(intlLocale())
                    : 'Never'}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="relative inline-block">
                    <button
                      onClick={() => setOpenMenuId(openMenuId === user.pk ? null : user.pk)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                    >
                      <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                    </button>

                    {openMenuId === user.pk && (
                      <>
                        {/* Overlay to close menu */}
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setOpenMenuId(null)}
                        />
                        {/* Dropdown menu */}
                        <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-border z-20">
                          <div className="py-1">
                            <button
                              onClick={() => {
                                onEdit(user)
                                setOpenMenuId(null)
                              }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                            >
                              <Edit className="w-4 h-4" />
                              Edit User
                            </button>
                            <button
                              onClick={() => {
                                onToggleActive(user)
                                setOpenMenuId(null)
                              }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                            >
                              {user.is_active ? (
                                <>
                                  <UserX className="w-4 h-4" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-4 h-4" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                onResetPassword(user)
                                setOpenMenuId(null)
                              }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                            >
                              <Key className="w-4 h-4" />
                              Reset Password
                            </button>
                            {onSignInHistory && (
                              <button
                                onClick={() => {
                                  onSignInHistory(user)
                                  setOpenMenuId(null)
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                              >
                                <History className="w-4 h-4" />
                                Sign-in history
                              </button>
                            )}
                            <div className="border-t border-border my-1" />
                            <button
                              onClick={() => {
                                onDelete(user)
                                setOpenMenuId(null)
                              }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete User
                            </button>
                          </div>
                        </div>
                      </>
                    )}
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
