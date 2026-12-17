/**
 * ProtectedRoute Component
 * Protects routes requiring authentication and specific roles/permissions
 */

import { useLocation, useNavigate } from '@tanstack/react-router'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { authService } from '../../services/api/authService'
import type {
  UserRole,
  AppModule,
  PermissionAction,
} from '../../types/auth.types'

interface ProtectedRouteProps {
  children: ReactNode
  /**
   * Required role(s) - user must have one of these roles
   */
  requiredRoles?: UserRole[]
  /**
   * Required permission - module and action to check
   */
  requiredPermission?: {
    module: AppModule
    action: PermissionAction
  }
  /**
   * Redirect path when not authenticated (defaults to /auth)
   */
  redirectTo?: string
  /**
   * Custom access denied component
   */
  accessDeniedComponent?: ReactNode
}

/**
 * ProtectedRoute - Protects routes based on authentication and authorization
 *
 * @example
 * // Basic authentication check
 * <ProtectedRoute>
 *   <Dashboard />
 * </ProtectedRoute>
 *
 * @example
 * // Require admin role
 * <ProtectedRoute requiredRoles={['super_admin', 'school_admin']}>
 *   <AdminPanel />
 * </ProtectedRoute>
 *
 * @example
 * // Require specific permission
 * <ProtectedRoute requiredPermission={{ module: 'users', action: 'manage' }}>
 *   <UserManagement />
 * </ProtectedRoute>
 */
export function ProtectedRoute({
  children,
  requiredRoles,
  requiredPermission,
  redirectTo = '/auth',
  accessDeniedComponent,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user, hasRole, hasPermission, getDashboardPath, validateSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [isValidating, setIsValidating] = useState(true)
  const hasRedirected = useRef(false)

  // Validate session with API when entering protected route
  useEffect(() => {
    const validate = async () => {
      setIsValidating(true)
      await validateSession()
      setIsValidating(false)
    }
    validate()
  }, [validateSession])

  // Redirect to login exactly once, imperatively, when auth check fails
  useEffect(() => {
    if (isLoading || isValidating || hasRedirected.current) {
      return
    }
    if (!isAuthenticated || !user) {
      hasRedirected.current = true
      const returnUrl = location.pathname + (location.searchStr || '')
      navigate({ to: redirectTo as '/auth', search: { redirect: returnUrl } })
    }
  }, [isLoading, isValidating, isAuthenticated, user, navigate, redirectTo, location.pathname, location.searchStr])

  // Forced password change: nothing behind a ProtectedRoute is reachable
  // until the user has changed their password.
  const passwordChangePending =
    authService.mustChangePassword() && location.pathname !== '/change-password'
  useEffect(() => {
    if (isLoading || isValidating || !isAuthenticated || !user) {
      return
    }
    if (passwordChangePending) {
      navigate({ to: '/change-password' })
    }
  }, [isLoading, isValidating, isAuthenticated, user, passwordChangePending, navigate])

  // Show loading state while checking authentication
  if (passwordChangePending || isLoading || isValidating || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Check role requirements
  if (requiredRoles && requiredRoles.length > 0) {
    const hasRequiredRole = requiredRoles.some((role) => hasRole(role))

    if (!hasRequiredRole) {
      // User doesn't have required role
      if (accessDeniedComponent) {
        return <>{accessDeniedComponent}</>
      }

      return (
        <AccessDenied
          message="You don't have the required role to access this page."
          dashboardPath={getDashboardPath()}
        />
      )
    }
  }

  // Check permission requirements
  if (requiredPermission) {
    const hasRequiredPermission = hasPermission(
      requiredPermission.module,
      requiredPermission.action
    )

    if (!hasRequiredPermission) {
      // User doesn't have required permission
      if (accessDeniedComponent) {
        return <>{accessDeniedComponent}</>
      }

      return (
        <AccessDenied
          message="You don't have permission to access this page."
          dashboardPath={getDashboardPath()}
        />
      )
    }
  }

  return <>{children}</>
}

/**
 * Default Access Denied component
 */
function AccessDenied({
  message,
  dashboardPath,
}: {
  message: string
  dashboardPath: string
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center max-w-md px-6">
        <div className="w-16 h-16 mx-auto mb-6 bg-destructive/10 rounded-full flex items-center justify-center">
          <svg
            className="w-8 h-8 text-destructive"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">
          Access Denied
        </h1>
        <p className="text-muted-foreground mb-6">{message}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={dashboardPath}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Go to Dashboard
          </a>
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors"
          >
            Go to Home
          </a>
        </div>
      </div>
    </div>
  )
}

/**
 * Higher-order component for protecting routes with roles
 */
// eslint-disable-next-line react-refresh/only-export-components
export function withProtectedRoute<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options?: {
    requiredRoles?: UserRole[]
    requiredPermission?: { module: AppModule; action: PermissionAction }
  }
) {
  return function ProtectedWrappedComponent(props: P) {
    return (
      <ProtectedRoute
        requiredRoles={options?.requiredRoles}
        requiredPermission={options?.requiredPermission}
      >
        <WrappedComponent {...props} />
      </ProtectedRoute>
    )
  }
}

/**
 * Admin protected route - requires super_admin or school_admin
 */
export function AdminRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['super_admin', 'school_admin']}>
      {children}
    </ProtectedRoute>
  )
}

/**
 * Staff protected route - requires school_staff role
 */
export function StaffRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['school_staff']}>
      {children}
    </ProtectedRoute>
  )
}

/**
 * Parent protected route - requires parent role
 */
export function ParentRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['parent']}>
      {children}
    </ProtectedRoute>
  )
}

/**
 * Student protected route - requires student role
 */
export function StudentRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['student']}>
      {children}
    </ProtectedRoute>
  )
}

/**
 * Group (chain) overview - requires group_admin
 */
export function GroupRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute requiredRoles={['group_admin']}>{children}</ProtectedRoute>
}

/**
 * Company console (/platform) - the Kaksha team (platform_staff) and the owner (super_admin).
 * What each person may DO inside it is decided by the API's capabilities, not by this guard.
 */
export function PlatformRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute requiredRoles={['platform_staff', 'super_admin']}>{children}</ProtectedRoute>
}
