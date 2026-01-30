import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_URL'] ?? 'http://localhost:8000/api'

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
  first_name: string
  last_name: string
  role?: string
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
        // Determine role based on is_superuser and is_staff
        let role = 'user'
        if (response.data.user.is_superuser) {
          role = 'super_admin'
        } else if (response.data.user.is_staff) {
          role = 'admin'
        }
        localStorage.setItem('userRole', role)
        const name = `${response.data.user.first_name} ${response.data.user.last_name}`.trim() || response.data.user.username
        localStorage.setItem('userName', name)
      }
    }

    return response.data
  }

  async register(
    email: string,
    password1: string,
    password2: string,
    firstName: string,
    lastName: string
  ): Promise<RegisterResponse> {
    const response = await axios.post(`${API_BASE_URL}/auth/registration/`, {
      email,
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
        let role = 'user'
        if (response.data.user.is_superuser) {
          role = 'super_admin'
        } else if (response.data.user.is_staff) {
          role = 'admin'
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
    if (!refreshToken) return null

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
}

export const authService = new AuthService()
