/**
 * Auth Context
 * Provides authentication state and methods throughout the application
 */

import {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import axios from 'axios'
import type {
  User,
  UserRole,
  GroupMembership,
  AppModule,
  PermissionAction,
  AuthState,
  AuthContextType,
  LoginCredentials,
} from '../types/auth.types'
import {
  hasRolePermission,
  getRolePermissions,
  getDashboardPathForRole,
} from '../config/permissions'
import { authService } from '../services/api/authService'
import { parseRole } from '../lib/roles'
import { clearSession } from '../lib/http'
import { isReadOnlyUser } from '../lib/groupAccess'
import { viewingPastYear } from '../lib/academicYear'
import { lookInActive } from '../lib/lookIn'

/** A company team member inside a look-in is shown the school console as a (read-only) school administrator. */
function viewsAsSchoolAdmin(role: UserRole, wanted: UserRole[]): boolean {
  return role === 'platform_staff' && wanted.includes('school_admin') && lookInActive()
}

// Initial auth state
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
}

// Action types
type AuthAction =
  | { type: 'AUTH_LOADING' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'CLEAR_ERROR' }

// Auth reducer
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_LOADING':
      return { ...state, isLoading: true, error: null }
    case 'AUTH_SUCCESS':
      return {
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      }
    case 'AUTH_ERROR':
      return {
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      }
    case 'AUTH_LOGOUT':
      return {
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      }
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    default:
      return state
  }
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Resolve the role from backend user data. An unknown or missing role is
// rejected (never defaulted to student, never guessed from is_staff).
function determineUserRole(userData: { role?: string }): UserRole {
  const role = parseRole(userData.role)
  if (!role) {
    throw new Error('Your account has no valid role. Please contact your school administrator.')
  }
  return role
}

// Transform backend user data to User type
function transformUserData(userData: {
  pk: number
  username: string
  email: string
  first_name: string
  last_name: string
  is_staff: boolean
  is_superuser: boolean
  is_active?: boolean
  phone?: string
  avatar?: string
  date_joined?: string
  last_login?: string
  role?: string
  student_id?: string
  organization?: { slug: string; name: string } | null
  group_memberships?: GroupMembership[]
}): User {
  const role = determineUserRole(userData)
  const permissions = getRolePermissions(role)

  return {
    pk: userData.pk,
    email: userData.email,
    username: userData.username,
    first_name: userData.first_name,
    last_name: userData.last_name,
    is_active: userData.is_active ?? true,
    is_staff: userData.is_staff,
    is_superuser: userData.is_superuser,
    role,
    phone: userData.phone,
    avatar: userData.avatar,
    date_joined: userData.date_joined,
    last_login: userData.last_login,
    student_id: userData.student_id,
    organization: userData.organization ?? null,
    group_memberships: role === 'group_admin' ? (userData.group_memberships ?? []) : undefined,
    permissions,
  }
}

// Auth Provider component
interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  // Initialize auth state - only check localStorage, don't call API
  // API validation happens lazily when user navigates to admin routes
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      dispatch({ type: 'AUTH_LOGOUT' })
    } else {
      // Token exists - mark as not loading but don't validate yet
      // The token will be validated when accessing protected routes
      const cachedRole = parseRole(localStorage.getItem('userRole'))
      const cachedName = localStorage.getItem('userName')

      if (cachedRole && cachedName) {
        // Use cached data to avoid API call on public pages
        const cachedUser: User = {
          pk: 0, // Will be updated on actual validation
          email: '',
          username: cachedName,
          first_name: cachedName.split(' ')[0] || '',
          last_name: cachedName.split(' ').slice(1).join(' ') || '',
          is_active: true,
          is_staff: cachedRole === 'super_admin' || cachedRole === 'school_admin',
          is_superuser: cachedRole === 'super_admin',
          role: cachedRole,
          permissions: getRolePermissions(cachedRole),
        }
        dispatch({ type: 'AUTH_SUCCESS', payload: cachedUser })
      } else {
        // No usable cached data (validated lazily on protected routes). An
        // unknown cached role is never trusted: wipe the session.
        if (localStorage.getItem('userRole') !== null && !cachedRole) {
          clearSession()
        }
        dispatch({ type: 'AUTH_LOGOUT' })
      }
    }
  }, [])

  // Login
  const login = useCallback(async (credentials: LoginCredentials) => {
    dispatch({ type: 'AUTH_LOADING' })

    try {
      const response = await authService.login(
        credentials.email,
        credentials.password
      )

      if (response.user) {
        const user = transformUserData(response.user)
        dispatch({ type: 'AUTH_SUCCESS', payload: user })
      } else {
        throw new Error('Invalid response from server')
      }
    } catch (error) {
      clearSession()
      const message =
        error instanceof Error ? error.message : 'Login failed. Please try again.'
      dispatch({ type: 'AUTH_ERROR', payload: message })
      throw error
    }
  }, [])

  // Logout
  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      clearSession()
      dispatch({ type: 'AUTH_LOGOUT' })
    }
  }, [])

  // Refresh user data
  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) {return}

    try {
      const userData = await authService.getCurrentUser()
      if (userData) {
        const user = transformUserData(userData)
        dispatch({ type: 'AUTH_SUCCESS', payload: user })
      }
    } catch (error) {
      console.error('Failed to refresh user:', error)
    }
  }, [])

  // Validate session with API - call this when entering admin routes
  const validateSession = useCallback(async (): Promise<boolean> => {
    const token = localStorage.getItem('token')
    if (!token) {
      dispatch({ type: 'AUTH_LOGOUT' })
      return false
    }

    try {
      // A 401 is refreshed + retried once by the shared axios interceptor.
      const userData = await authService.getCurrentUser()
      if (userData) {
        const user = transformUserData(userData)
        dispatch({ type: 'AUTH_SUCCESS', payload: user })

        // Update localStorage with fresh data
        localStorage.setItem('userRole', user.role)
        const name =
          `${user.first_name} ${user.last_name}`.trim() || user.username
        localStorage.setItem('userName', name)
        if (user.student_id) {
          localStorage.setItem('studentId', String(user.student_id))
        }
        return true
      }
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 403 &&
        error.response.data?.code === 'password_change_required'
      ) {
        // Valid session, but the API only allows the password change for now.
        // Keep the session (the interceptor already flagged it and ProtectedRoute
        // redirects to /change-password).
        localStorage.setItem('mustChangePassword', 'true')
        return true
      }
      console.error('Session validation failed:', error)
    }
    // Validation failed: never keep a stale token/cached user around, or
    // /auth would bounce back to the dashboard in a loop.
    clearSession()
    dispatch({ type: 'AUTH_LOGOUT' })
    return false
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' })
  }, [])

  // A group viewer inside a school may look but not change anything.
  // (and so is anyone looking at a past academic year: old records are history, not a workspace)
  const readOnly = isReadOnlyUser(state.user) || viewingPastYear()

  // Check if user has permission for module and action
  const hasPermission = useCallback(
    (module: AppModule, action: PermissionAction): boolean => {
      if (!state.user) {return false}
      if (readOnly && action !== 'view') {return false}
      return hasRolePermission(state.user.role, module, action)
    },
    [state.user, readOnly]
  )

  // Check if user has specific role(s)
  const hasRole = useCallback(
    (roles: UserRole | UserRole[]): boolean => {
      if (!state.user) {return false}
      const roleArray = Array.isArray(roles) ? roles : [roles]
      return roleArray.includes(state.user.role) || viewsAsSchoolAdmin(state.user.role, roleArray)
    },
    [state.user]
  )

  // Check if user has any of the specified roles
  const hasAnyRole = useCallback(
    (roles: UserRole[]): boolean => {
      if (!state.user) {return false}
      return roles.includes(state.user.role) || viewsAsSchoolAdmin(state.user.role, roles)
    },
    [state.user]
  )

  // Get dashboard path for current user
  const getDashboardPath = useCallback((): string => {
    if (!state.user) {return '/auth'}
    return getDashboardPathForRole(state.user.role)
  }, [state.user])

  // Get current token
  const getToken = useCallback((): string | null => {
    return localStorage.getItem('token')
  }, [])

  const value: AuthContextType = {
    user: state.user,
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    error: state.error,
    login,
    logout,
    refreshUser,
    validateSession,
    clearError,
    hasPermission,
    hasRole,
    hasAnyRole,
    getDashboardPath,
    readOnly,
    getToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Hook to use auth context
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Export context for testing
export { AuthContext }
