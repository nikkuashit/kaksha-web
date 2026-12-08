import axios from 'axios'
import type {
  GroupMembership,
  UserRole,
  CreateUserPayload,
  CreateUserResponse,
  UpdateUserPayload,
  UsersListResponse,
  BulkImportPayload,
  BulkImportResponse,
} from '../../types/auth.types'
import { parseRole } from '../../lib/roles'
import { clearSession } from '../../lib/http'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface LoginResponse {
  access: string
  refresh: string
  user: {
    pk: number
    username: string
    email: string
    first_name: string
    last_name: string
    is_staff: boolean
    is_superuser: boolean
    role?: string
    must_change_password?: boolean
    student_id?: string
    organization?: { slug: string; name: string }
    /** group_admin only */
    group_memberships?: GroupMembership[]
  }
}

export interface RegisterResponse {
  access: string
  refresh: string
  user: {
    pk: number
    username: string
    email: string
    first_name: string
    last_name: string
    is_staff: boolean
    is_superuser: boolean
    role?: string
  }
}

export interface UserProfile {
  pk: number
  email: string
  username: string
  first_name: string
  last_name: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  role: UserRole
  phone?: string
  avatar?: string
  date_joined?: string
  last_login?: string
  student_id?: string
  organization?: { slug: string; name: string } | null
  /** group_admin only */
  group_memberships?: GroupMembership[]
}

export interface RoleInfo {
  id: string
  name: string
  display_name: string
  description?: string
}

// Helper to get auth headers
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Stores a {access, refresh, user} auth response into localStorage using
 * the exact same keys authService.login() uses, so AuthContext picks it
 * up identically regardless of which flow produced the tokens (normal
 * login, signup, or demo-login).
 */
export function storeAuthResponse(data: LoginResponse) {
  localStorage.setItem('token', data.access)
  localStorage.setItem('refreshToken', data.refresh)

  if (data.user) {
    persistUser(data.user)
  }
}

/**
 * Persists the logged-in user's cached fields. An unknown or missing role is
 * NOT defaulted to student: the session is wiped and an error is thrown.
 */
function persistUser(user: LoginResponse['user']) {
  const role = parseRole(user.role)
  if (!role) {
    clearSession()
    throw new Error('Your account has no valid role. Please contact your school administrator.')
  }
  localStorage.setItem('userRole', role)
  const name = `${user.first_name} ${user.last_name}`.trim() || user.username
  localStorage.setItem('userName', name)
  if (user.student_id) {
    localStorage.setItem('studentId', String(user.student_id))
  } else {
    localStorage.removeItem('studentId')
  }

  if (user.must_change_password) {
    localStorage.setItem('mustChangePassword', 'true')
  } else {
    localStorage.removeItem('mustChangePassword')
  }
}

class AuthService {
  async login(email: string, password: string): Promise<LoginResponse> {
    // Backend uses 'username' field - we use email as username
    const response = await axios.post(`${API_BASE_URL}/auth/login/`, {
      username: email,
      password
    })

    // A normal login is never a demo session; drop any stale demo flag
    localStorage.removeItem('demo_mode')

    // Store tokens
    if (response.data.access) {
      localStorage.setItem('token', response.data.access)
      localStorage.setItem('refreshToken', response.data.refresh)

      if (response.data.user) {
        persistUser(response.data.user)
      }
    }

    return response.data
  }

  async register(
    email: string,
    password1: string,
    password2: string,
    firstName: string,
    lastName: string,
    username?: string
  ): Promise<RegisterResponse> {
    const response = await axios.post(`${API_BASE_URL}/auth/registration/`, {
      email,
      username: username || email.split('@')[0], // Use provided username or derive from email
      password1,
      password2,
      first_name: firstName,
      last_name: lastName
    })

    // Store tokens
    if (response.data.access) {
      localStorage.setItem('token', response.data.access)
      localStorage.setItem('refreshToken', response.data.refresh)

      if (response.data.user) {
        const role = parseRole(response.data.user.role)
        if (role) {
          localStorage.setItem('userRole', role)
        }
        const name = `${response.data.user.first_name} ${response.data.user.last_name}`.trim() || response.data.user.username
        localStorage.setItem('userName', name)
      }
    }

    return response.data
  }

  async logout(): Promise<void> {
    try {
      const token = localStorage.getItem('token')
      const refresh = localStorage.getItem('refreshToken')
      if (token) {
        // The API blacklists the refresh token on logout, so it must be sent.
        await axios.post(`${API_BASE_URL}/auth/logout/`, { refresh }, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      clearSession()
    }
  }

  async refreshToken(): Promise<string | null> {
    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) {return null}

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
        refresh: refreshToken
      })

      if (response.data.access) {
        localStorage.setItem('token', response.data.access)
        return response.data.access
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
      clearSession()
    }

    return null
  }

  /**
   * Get current authenticated user's profile
   */
  async getCurrentUser(): Promise<UserProfile | null> {
    const response = await axios.get(`${API_BASE_URL}/auth/user/`, {
      headers: getAuthHeaders(),
      timeout: 8000,
    })
    return response.data
  }

  /**
   * Get list of all users (admin only)
   */
  async getUsers(params?: {
    page?: number
    page_size?: number
    role?: UserRole
    search?: string
    is_active?: boolean
  }): Promise<UsersListResponse | UserProfile[]> {
    const response = await axios.get(`${API_BASE_URL}/accounts/users/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  /**
   * Get a single user by ID
   */
  async getUser(userId: number): Promise<UserProfile> {
    const response = await axios.get(`${API_BASE_URL}/accounts/users/${userId}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  /**
   * Create a new user (admin only)
   * Supports auto_generate_credentials flag for automatic username/password generation
   */
  async createUser(data: CreateUserPayload): Promise<CreateUserResponse> {
    // Log the data being sent for debugging
    console.log('Creating user with data:', JSON.stringify(data, null, 2))

    const response = await axios.post(`${API_BASE_URL}/accounts/users/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  /**
   * Bulk import users from Excel file
   */
  async bulkImportUsers(payload: BulkImportPayload): Promise<BulkImportResponse> {
    const formData = new FormData()
    formData.append('file', payload.file)
    formData.append('role', payload.role)
    if (payload.send_sms !== undefined) {
      formData.append('send_sms', String(payload.send_sms))
    }

    const response = await axios.post(`${API_BASE_URL}/accounts/users/bulk-import/`, formData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  /**
   * Download bulk import template
   */
  async downloadImportTemplate(role: 'school_staff' | 'parent' | 'student'): Promise<Blob> {
    const response = await axios.get(`${API_BASE_URL}/accounts/users/import-template/`, {
      headers: getAuthHeaders(),
      params: { role },
      responseType: 'blob'
    })
    return response.data
  }

  /**
   * Update an existing user
   */
  async updateUser(userId: number, data: UpdateUserPayload): Promise<UserProfile> {
    // Use FormData if avatar file is included
    if (data.avatar) {
      const formData = new FormData()
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined) {
          if (value instanceof File) {
            formData.append(key, value)
          } else if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value))
          } else {
            formData.append(key, String(value))
          }
        }
      })

      const response = await axios.patch(`${API_BASE_URL}/accounts/users/${userId}/`, formData, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    }

    const response = await axios.patch(`${API_BASE_URL}/accounts/users/${userId}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  /**
   * Delete a user (admin only)
   */
  async deleteUser(userId: number): Promise<void> {
    await axios.delete(`${API_BASE_URL}/accounts/users/${userId}/`, {
      headers: getAuthHeaders()
    })
  }

  /**
   * Toggle user active status
   */
  async toggleUserActive(userId: number, isActive: boolean): Promise<UserProfile> {
    return this.updateUser(userId, { is_active: isActive })
  }

  /**
   * Change user password (admin)
   */
  async changeUserPassword(userId: number, newPassword: string): Promise<void> {
    await axios.post(`${API_BASE_URL}/accounts/users/${userId}/set_password/`,
      { password: newPassword },
      { headers: getAuthHeaders() }
    )
  }

  /**
   * Change own password (self-service)
   * If must_change_password is true, current_password is not required
   */
  async changeMyPassword(data: {
    new_password: string
    current_password?: string
    new_username?: string
  }): Promise<{ message: string; username: string; must_change_password: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/accounts/users/change-password/`, data, {
      headers: getAuthHeaders()
    })

    // Clear the must_change_password flag on success
    localStorage.removeItem('mustChangePassword')

    // Update username in localStorage if changed
    if (data.new_username) {
      localStorage.setItem('userName', data.new_username)
    }

    return response.data
  }

  /**
   * Get available roles
   */
  async getRoles(): Promise<RoleInfo[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/accounts/roles/`, {
        headers: getAuthHeaders()
      })
      return response.data
    } catch {
      // If endpoint doesn't exist, return static roles
      console.warn('Roles endpoint not available, using static roles')
      return [
        { id: 'school_admin', name: 'school_admin', display_name: 'School Administrator' },
        { id: 'school_staff', name: 'school_staff', display_name: 'Staff / Teacher' },
        { id: 'counsellor', name: 'counsellor', display_name: 'Counsellor' },
        { id: 'clerk', name: 'clerk', display_name: 'Office Clerk' },
        { id: 'accountant', name: 'accountant', display_name: 'Accountant' },
        { id: 'nurse', name: 'nurse', display_name: 'School Nurse' },
        { id: 'parent', name: 'parent', display_name: 'Parent / Guardian' },
        { id: 'student', name: 'student', display_name: 'Student' },
      ]
    }
  }

  getToken(): string | null {
    return localStorage.getItem('token')
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token')
  }

  getUserRole(): string | null {
    return localStorage.getItem('userRole')
  }

  getUserName(): string | null {
    return localStorage.getItem('userName')
  }

  mustChangePassword(): boolean {
    return localStorage.getItem('mustChangePassword') === 'true'
  }

  clearMustChangePassword(): void {
    localStorage.removeItem('mustChangePassword')
  }
}

export const authService = new AuthService()
