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
  ResetPasswordModal,
  BulkImportModal,
  type CreateUserFormData,
} from '../../components/admin/users'
import { ConfirmDialog } from '../../components/shared'
import { Plus, RefreshCw, Users as UsersIcon, FileSpreadsheet } from 'lucide-react'
import type { UserProfile, UserRole } from '../../types/auth.types'
import { SignInHistoryDialog } from '../../components/admin/audit/SignInHistoryDialog'
import { authService } from '../../services/api/authService'
import { toast } from 'sonner'
import { AxiosError } from 'axios'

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

  // Total count for display
  const [totalCount, setTotalCount] = useState(0)

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isToggleActiveDialogOpen, setIsToggleActiveDialogOpen] = useState(false)
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false)
  const [isBulkImportModalOpen, setIsBulkImportModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null)
  const [historyUser, setHistoryUser] = useState<UserProfile | null>(null)

  // Loading states for actions
  const [isDeleting, setIsDeleting] = useState(false)
  const [isToggling, setIsToggling] = useState(false)

  // Fetch users (no pagination - fetch all)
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
        page: 1,
        page_size: 1000, // Fetch all users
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
      // Handle both paginated response (with results/count) and plain array
      const usersData = Array.isArray(response) ? response : (response.results || [])
      const count = Array.isArray(response) ? response.length : (response.count || 0)
      setUsers(usersData)
      setTotalCount(count)
    } catch (err) {
      console.error('Failed to fetch users:', err)
      setError('Failed to load users. Please try again.')
      setUsers([])
    } finally {
      setIsLoading(false)
    }
  }, [roleFilter, search, statusFilter])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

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
        case 'last_login':
          aVal = a.last_login || ''
          bVal = b.last_login || ''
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
  }

  // Create user
  const handleCreateUser = async (data: CreateUserFormData) => {
    try {
      const response = await authService.createUser({
        email: data.email || '',
        username: data.username,
        password: data.password,
        first_name: data.first_name,
        last_name: data.last_name,
        role: data.role,
        is_active: data.is_active,
        phone: data.phone,
        auto_generate_credentials: data.auto_generate_credentials,
        employee_id: data.employee_id,
      })
      toast.success('User created successfully!')
      fetchUsers()
      return response
    } catch (err) {
      // Parse backend validation errors
      if (err instanceof AxiosError && err.response?.data) {
        const errorData = err.response.data
        // Handle field-specific errors
        const errorMessages: string[] = []

        if (typeof errorData === 'object') {
          for (const [field, messages] of Object.entries(errorData)) {
            if (Array.isArray(messages)) {
              errorMessages.push(`${field}: ${messages.join(', ')}`)
            } else if (typeof messages === 'string') {
              errorMessages.push(`${field}: ${messages}`)
            }
          }
        }

        if (errorMessages.length > 0) {
          throw new Error(errorMessages.join('\n'))
        }
      }

      // Generic error
      throw new Error('Failed to create user. Please check the form and try again.')
    }
  }

  // Edit user
  const handleEditUser = async (userId: number, data: Record<string, unknown>) => {
    await authService.updateUser(userId, data as Parameters<typeof authService.updateUser>[1])
    fetchUsers()
  }

  // Delete user
  const handleDeleteUser = async () => {
    if (!selectedUser) {return}

    setIsDeleting(true)
    try {
      await authService.deleteUser(selectedUser.pk)
      toast.success('User deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err) {
      console.error('Failed to delete user:', err)
      toast.error('Failed to delete user. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Toggle active status
  const handleToggleActive = async () => {
    if (!selectedUser) {return}

    setIsToggling(true)
    try {
      await authService.toggleUserActive(selectedUser.pk, !selectedUser.is_active)
      toast.success(`User ${selectedUser.is_active ? 'deactivated' : 'activated'} successfully`)
      setIsToggleActiveDialogOpen(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err) {
      console.error('Failed to toggle user status:', err)
      toast.error('Failed to update user status. Please try again.')
    } finally {
      setIsToggling(false)
    }
  }

  // Reset password
  const handleResetPassword = async (userId: number, newPassword: string) => {
    await authService.changeUserPassword(userId, newPassword)
  }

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
              aria-label="Refresh users list"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setIsBulkImportModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 border border-input bg-background text-foreground font-medium rounded-lg hover:bg-muted transition-colors"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Bulk Import
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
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
                  {users.filter(u => u.role === 'parent').length}
                </p>
                <p className="text-sm text-muted-foreground">Parents</p>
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
          onSignInHistory={setHistoryUser}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
        />

        <SignInHistoryDialog user={historyUser} onClose={() => setHistoryUser(null)} />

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
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDeleteUser}
          onClose={() => {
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
          confirmText={selectedUser?.is_active ? 'Deactivate' : 'Activate'}
          variant={selectedUser?.is_active ? 'warning' : 'info'}
          isLoading={isToggling}
          onConfirm={handleToggleActive}
          onClose={() => {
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

        {/* Bulk Import Modal */}
        <BulkImportModal
          isOpen={isBulkImportModalOpen}
          onClose={() => setIsBulkImportModalOpen(false)}
          onSuccess={fetchUsers}
        />
      </div>
    </AdminLayout>
  )
}
