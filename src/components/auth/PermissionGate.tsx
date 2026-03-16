/**
 * PermissionGate Component
 * Conditionally renders children based on user permissions
 */

import type { ReactNode } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import type {
  UserRole,
  AppModule,
  PermissionAction,
} from '../../types/auth.types'

interface PermissionGateProps {
  children: ReactNode
  /**
   * Module to check permission for
   */
  module?: AppModule
  /**
   * Action to check (defaults to 'view')
   */
  action?: PermissionAction
  /**
   * Required role(s) - user must have one of these roles
   */
  roles?: UserRole | UserRole[]
  /**
   * Fallback content to render if permission denied
   */
  fallback?: ReactNode
  /**
   * If true, inverts the permission check (shows children if NOT permitted)
   */
  invert?: boolean
}

/**
 * Component for conditional rendering based on permissions
 *
 * @example
 * // Check for specific module permission
 * <PermissionGate module="users" action="create">
 *   <CreateUserButton />
 * </PermissionGate>
 *
 * @example
 * // Check for role
 * <PermissionGate roles={['school_admin', 'super_admin']}>
 *   <AdminOnlyContent />
 * </PermissionGate>
 *
 * @example
 * // With fallback
 * <PermissionGate module="reports" fallback={<UpgradePrompt />}>
 *   <ReportsPanel />
 * </PermissionGate>
 */
export function PermissionGate({
  children,
  module,
  action = 'view',
  roles,
  fallback = null,
  invert = false,
}: PermissionGateProps) {
  const { user, hasPermission, hasRole, hasAnyRole } = useAuth()

  // Not authenticated - deny access
  if (!user) {
    return invert ? <>{children}</> : <>{fallback}</>
  }

  let hasAccess = true

  // Check module permission
  if (module) {
    hasAccess = hasPermission(module, action)
  }

  // Check role requirement
  if (roles && hasAccess) {
    if (Array.isArray(roles)) {
      hasAccess = hasAnyRole(roles)
    } else {
      hasAccess = hasRole(roles)
    }
  }

  // Apply inversion if needed
  const shouldRender = invert ? !hasAccess : hasAccess

  return shouldRender ? <>{children}</> : <>{fallback}</>
}

/**
 * Higher-order component for permission-based rendering
 */
// eslint-disable-next-line react-refresh/only-export-components
export function withPermission<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  module: AppModule,
  action: PermissionAction = 'view'
) {
  return function PermissionWrappedComponent(props: P) {
    return (
      <PermissionGate module={module} action={action}>
        <WrappedComponent {...props} />
      </PermissionGate>
    )
  }
}

/**
 * Higher-order component for role-based rendering
 */
// eslint-disable-next-line react-refresh/only-export-components
export function withRole<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  roles: UserRole | UserRole[]
) {
  return function RoleWrappedComponent(props: P) {
    return (
      <PermissionGate roles={roles}>
        <WrappedComponent {...props} />
      </PermissionGate>
    )
  }
}

// Convenience components for common permission patterns

/**
 * Only renders for admin users (super_admin or school_admin)
 */
export function AdminOnly({
  children,
  fallback = null,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate
      roles={['super_admin', 'school_admin']}
      fallback={fallback}
    >
      {children}
    </PermissionGate>
  )
}

/**
 * Only renders for super admin users
 */
export function SuperAdminOnly({
  children,
  fallback = null,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate roles="super_admin" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Only renders for staff (teachers)
 */
export function StaffOnly({
  children,
  fallback = null,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate roles="school_staff" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Only renders for parents
 */
export function ParentOnly({
  children,
  fallback = null,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate roles="parent" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Only renders for students
 */
export function StudentOnly({
  children,
  fallback = null,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate roles="student" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Renders if user can create in the specified module
 */
export function CanCreate({
  children,
  module,
  fallback = null,
}: {
  children: ReactNode
  module: AppModule
  fallback?: ReactNode
}) {
  return (
    <PermissionGate module={module} action="create" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Renders if user can edit in the specified module
 */
export function CanEdit({
  children,
  module,
  fallback = null,
}: {
  children: ReactNode
  module: AppModule
  fallback?: ReactNode
}) {
  return (
    <PermissionGate module={module} action="edit" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/**
 * Renders if user can delete in the specified module
 */
export function CanDelete({
  children,
  module,
  fallback = null,
}: {
  children: ReactNode
  module: AppModule
  fallback?: ReactNode
}) {
  return (
    <PermissionGate module={module} action="delete" fallback={fallback}>
      {children}
    </PermissionGate>
  )
}
