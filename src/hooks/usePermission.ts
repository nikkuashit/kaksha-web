/**
 * Permission Hooks
 * Hooks for checking user permissions and roles
 */

import { useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import type {
  UserRole,
  AppModule,
  PermissionAction,
  Permission,
} from '../types/auth.types'
import {
  hasRolePermission,
  getRolePermissions,
  getNavMenuForRole,
  type NavMenuItem,
} from '../config/permissions'

/**
 * Check if the current user has permission for a specific module and action
 */
export function usePermission(
  module: AppModule,
  action: PermissionAction
): boolean {
  const { user, readOnly } = useAuth()

  return useMemo(() => {
    if (!user) {return false}
    if (readOnly && action !== 'view') {return false}
    return hasRolePermission(user.role, module, action)
  }, [user, readOnly, module, action])
}

/**
 * Check if the current user has any of the specified roles
 */
export function useRole(roles: UserRole | UserRole[]): boolean {
  const { user } = useAuth()

  return useMemo(() => {
    if (!user) {return false}
    const roleArray = Array.isArray(roles) ? roles : [roles]
    return roleArray.includes(user.role)
  }, [user, roles])
}

/**
 * Get the current user's role
 */
export function useUserRole(): UserRole | null {
  const { user } = useAuth()
  return user?.role ?? null
}

/**
 * Get all permissions for the current user
 */
export function useUserPermissions(): Permission[] {
  const { user } = useAuth()

  return useMemo(() => {
    if (!user) {return []}
    return getRolePermissions(user.role)
  }, [user])
}

/**
 * Check if user can access a specific module (view permission)
 */
export function useCanAccess(module: AppModule): boolean {
  return usePermission(module, 'view')
}

/**
 * Check if user can create in a specific module
 */
export function useCanCreate(module: AppModule): boolean {
  return usePermission(module, 'create')
}

/**
 * Check if user can edit in a specific module
 */
export function useCanEdit(module: AppModule): boolean {
  return usePermission(module, 'edit')
}

/**
 * Check if user can delete in a specific module
 */
export function useCanDelete(module: AppModule): boolean {
  return usePermission(module, 'delete')
}

/**
 * Check if user can manage a specific module (full access)
 */
export function useCanManage(module: AppModule): boolean {
  return usePermission(module, 'manage')
}

/**
 * Get navigation menu items for current user
 */
export function useNavMenu(): NavMenuItem[] {
  const { user } = useAuth()

  return useMemo(() => {
    if (!user) {return []}
    return getNavMenuForRole(user.role)
  }, [user])
}

/**
 * Check if current user is an admin (super_admin or school_admin)
 */
export function useIsAdmin(): boolean {
  return useRole(['super_admin', 'school_admin'])
}

/**
 * Check if current user is a super admin
 */
export function useIsSuperAdmin(): boolean {
  return useRole('super_admin')
}

/**
 * Check if current user is staff (teacher)
 */
export function useIsStaff(): boolean {
  return useRole('school_staff')
}

/**
 * Check if current user is a parent
 */
export function useIsParent(): boolean {
  return useRole('parent')
}

/**
 * Check if current user is a student
 */
export function useIsStudent(): boolean {
  return useRole('student')
}

/**
 * Get module permissions for current user
 * Returns object with boolean flags for each action
 */
export function useModulePermissions(module: AppModule): {
  canView: boolean
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  canManage: boolean
} {
  const { user } = useAuth()

  return useMemo(() => {
    if (!user) {
      return {
        canView: false,
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canManage: false,
      }
    }

    return {
      canView: hasRolePermission(user.role, module, 'view'),
      canCreate: hasRolePermission(user.role, module, 'create'),
      canEdit: hasRolePermission(user.role, module, 'edit'),
      canDelete: hasRolePermission(user.role, module, 'delete'),
      canManage: hasRolePermission(user.role, module, 'manage'),
    }
  }, [user, module])
}

/**
 * True while a group viewer is inside a school: hide or disable create / edit /
 * delete controls with this (the API refuses those writes with a 403 anyway).
 */
export function useReadOnly(): boolean {
  const { readOnly } = useAuth()
  return !!readOnly
}
