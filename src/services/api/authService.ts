import axios from 'axios'
import type {
  UserRole,
  CreateUserPayload,
  CreateUserResponse,
  UpdateUserPayload,
  UsersListResponse,
  BulkImportPayload,
  BulkImportResponse,
} from '../../types/auth.types'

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

class AuthService {
  async login(email: string, password: string): Promise<LoginResponse> {
    // Backend uses 'username' field - we use email as username
    const response = await axios.post(`${API_BASE_URL}/auth/login/`, {
      username: email,
      password
    })

    // Store tokens
    if (response.data.access) {
      localStorage.setItem('token', response.data.access)
      localStorage.setItem('refreshToken', response.data.refresh)

      // Get user info and store role
      if (response.data.user) {
        // First check for explicit role from backend
        let role = response.data.user.role

        // Fallback to is_superuser and is_staff flags
        if (!role) {
          if (response.data.user.is_superuser) {
            role = 'super_admin'
          } else if (response.data.user.is_staff) {
            role = 'school_admin'
          } else {
            role = 'student' // Default role
          }
        }

        localStorage.setItem('userRole', role)
        const name = `${response.data.user.first_name} ${response.data.user.last_name}`.trim() || response.data.user.username
        localStorage.setItem('userName', name)

        // Store must_change_password flag
        if (response.data.user.must_change_password) {
          localStorage.setItem('mustChangePassword', 'true')
        } else {
          localStorage.removeItem('mustChangePassword')
        }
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
        // Determine role based on is_superuser and is_staff
        let role = 'student'
        if (response.data.user.is_superuser) {
          role = 'super_admin'
        } else if (response.data.user.is_staff) {
          role = 'school_admin'
        }
        localStorage.setItem('userRole', role)
        const name = `${response.data.user.first_name} ${response.data.user.last_name}`.trim() || response.data.user.username
        localStorage.setItem('userName', name)
      }
    }

    return response.data
  }

  async logout(): Promise<void> {
    try {
      const token = localStorage.getItem('token')
      if (token) {
        await axios.post(`${API_BASE_URL}/auth/logout/`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('userRole')
      localStorage.removeItem('userName')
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
      this.logout()
    }

    return null
  }

  /**
   * Get current authenticated user's profile
   */
  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/user/`, {
        headers: getAuthHeaders()
      })
      return response.data
    } catch (error) {
      console.error('Failed to get current user:', error)
      return null
    }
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
