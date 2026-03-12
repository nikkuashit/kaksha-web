/**
 * Admin Users Management Page
 * Full CRUD interface for managing users
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  UsersTable,
  UserFilters,
  CreateUserModal,
  EditUserModal,
  ConfirmDialog,
  ResetPasswordModal,
} from '../../components/admin/users'
import type { CreateUserFormData } from '../../components/admin/users'
import { Plus, RefreshCw, Users as UsersIcon } from 'lucide-react'
import type { UserProfile, UserRole } from '../../types/auth.types'
import { authService } from '../../services/api/authService'

export const Route = createFileRoute('/admin/users')({
  component: UsersManager,
})

function UsersManager() {
  // State
  const [users, setUsers] = useState<UserProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  // Sorting
  const [sortField, setSortField] = useState<string>('date_joined')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 20

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isToggleActiveDialogOpen, setIsToggleActiveDialogOpen] = useState(false)
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null)

  // Loading states for actions
  const [isDeleting, setIsDeleting] = useState(false)
  const [isToggling, setIsToggling] = useState(false)

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params: {
        page: number
        page_size: number
        role?: UserRole
        search?: string
        is_active?: boolean
      } = {
        page: currentPage,
        page_size: pageSize,
      }

      if (roleFilter) {
        params.role = roleFilter
      }
      if (search) {
        params.search = search
      }
      if (statusFilter !== 'all') {
        params.is_active = statusFilter === 'active'
      }

      const response = await authService.getUsers(params)
      setUsers(response.results || [])
      setTotalCount(response.count || 0)
    } catch (err) {
      console.error('Failed to fetch users:', err)
      setError('Failed to load users. Please try again.')
      setUsers([])
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, roleFilter, search, statusFilter])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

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
  }, [roleFilter, statusFilter])

  // Sort users client-side (for now)
  const sortedUsers = useMemo(() => {
    const sorted = [...users].sort((a, b) => {
      let aVal: string | number | boolean | undefined
      let bVal: string | number | boolean | undefined

      switch (sortField) {
        case 'username':
          aVal = a.username.toLowerCase()
          bVal = b.username.toLowerCase()
          break
        case 'email':
          aVal = a.email.toLowerCase()
          bVal = b.email.toLowerCase()
          break
        case 'role':
          aVal = a.role || ''
          bVal = b.role || ''
          break
        case 'date_joined':
          aVal = a.date_joined || ''
          bVal = b.date_joined || ''
          break
        default:
          return 0
      }

      if (aVal === undefined || bVal === undefined) return 0
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [users, sortField, sortDirection])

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
    setRoleFilter('')
    setStatusFilter('all')
    setCurrentPage(1)
  }

  // Create user
  const handleCreateUser = async (data: CreateUserFormData) => {
    await authService.createUser({
      email: data.email,
      username: data.username,
      password: data.password,
      first_name: data.first_name,
      last_name: data.last_name,
      role: data.role,
      is_active: data.is_active,
      phone: data.phone,
    })
    fetchUsers()
  }

  // Edit user
  const handleEditUser = async (userId: number, data: Record<string, unknown>) => {
    await authService.updateUser(userId, data as Parameters<typeof authService.updateUser>[1])
    fetchUsers()
  }

  // Delete user
  const handleDeleteUser = async () => {
    if (!selectedUser) return

    setIsDeleting(true)
    try {
      await authService.deleteUser(selectedUser.pk)
      setIsDeleteDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err) {
      console.error('Failed to delete user:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  // Toggle active status
  const handleToggleActive = async () => {
    if (!selectedUser) return

    setIsToggling(true)
    try {
      await authService.toggleUserActive(selectedUser.pk, !selectedUser.is_active)
      setIsToggleActiveDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err) {
      console.error('Failed to toggle user status:', err)
    } finally {
      setIsToggling(false)
    }
  }

  // Reset password
  const handleResetPassword = async (userId: number, newPassword: string) => {
    await authService.changeUserPassword(userId, newPassword)
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Users</h1>
            <p className="text-muted-foreground">
              Manage users, roles, and permissions
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchUsers}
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
              Add User
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <UsersIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalCount}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <UsersIcon className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {users.filter(u => u.is_active).length}
                </p>
                <p className="text-sm text-muted-foreground">Active Users</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <UsersIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {users.filter(u => u.role === 'school_staff' || u.is_staff).length}
                </p>
                <p className="text-sm text-muted-foreground">Staff Members</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-100 rounded-lg">
                <UsersIcon className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {users.filter(u => u.role === 'student').length}
                </p>
                <p className="text-sm text-muted-foreground">Students</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <UserFilters
          search={search}
          onSearchChange={setSearch}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onClearFilters={handleClearFilters}
        />

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Table */}
        <UsersTable
          users={sortedUsers}
          isLoading={isLoading}
          onEdit={(user) => {
            setSelectedUser(user)
            setIsEditModalOpen(true)
          }}
          onDelete={(user) => {
            setSelectedUser(user)
            setIsDeleteDialogOpen(true)
          }}
          onToggleActive={(user) => {
            setSelectedUser(user)
            setIsToggleActiveDialogOpen(true)
          }}
          onResetPassword={(user) => {
            setSelectedUser(user)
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
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} users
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

        {/* Create User Modal */}
        <CreateUserModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateUser}
        />

        {/* Edit User Modal */}
        <EditUserModal
          isOpen={isEditModalOpen}
          user={selectedUser}
          onClose={() => {
            setIsEditModalOpen(false)
            setSelectedUser(null)
          }}
          onSubmit={handleEditUser}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title="Delete User"
          message={`Are you sure you want to delete ${selectedUser?.first_name} ${selectedUser?.last_name}? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteUser}
          onCancel={() => {
            setIsDeleteDialogOpen(false)
            setSelectedUser(null)
          }}
        />

        {/* Toggle Active Confirmation */}
        <ConfirmDialog
          isOpen={isToggleActiveDialogOpen}
          title={selectedUser?.is_active ? 'Deactivate User' : 'Activate User'}
          message={
            selectedUser?.is_active
              ? `Are you sure you want to deactivate ${selectedUser?.first_name} ${selectedUser?.last_name}? They will no longer be able to log in.`
              : `Are you sure you want to activate ${selectedUser?.first_name} ${selectedUser?.last_name}? They will be able to log in again.`
          }
          confirmLabel={selectedUser?.is_active ? 'Deactivate' : 'Activate'}
          variant={selectedUser?.is_active ? 'warning' : 'info'}
          isLoading={isToggling}
          onConfirm={handleToggleActive}
          onCancel={() => {
            setIsToggleActiveDialogOpen(false)
            setSelectedUser(null)
          }}
        />

        {/* Reset Password Modal */}
        <ResetPasswordModal
          isOpen={isResetPasswordModalOpen}
          user={selectedUser}
          onClose={() => {
            setIsResetPasswordModalOpen(false)
            setSelectedUser(null)
          }}
          onSubmit={handleResetPassword}
        />
      </div>
    </AdminLayout>
  )
}
