/**
 * The signed-in user's own profile (kaksha-api, /accounts/users/).
 *
 *   GET|PATCH  /accounts/users/me/               PATCH accepts first_name, last_name, phone, address, bio.
 *                                                A platform owner with no profile row gets one on first save.
 *   POST       /accounts/users/change-password/  {current_password, new_password}; 400 {field: [msg]} when refused.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface MyProfile {
  username: string
  email: string
  first_name: string
  last_name: string
  role: string | null
  phone: string
}

export interface MyProfileUpdate {
  first_name: string
  last_name: string
  phone: string
}

function normalise(raw: Record<string, unknown>): MyProfile {
  const text = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    username: text(raw.username),
    email: text(raw.email),
    first_name: text(raw.first_name),
    last_name: text(raw.last_name),
    role: typeof raw.role === 'string' ? raw.role : null,
    phone: text(raw.phone),
  }
}

export const profileApi = {
  async get(): Promise<MyProfile> {
    const { data } = await axios.get(`${API_BASE_URL}/accounts/users/me/`, { headers: headers() })
    return normalise(data)
  },

  async update(body: MyProfileUpdate): Promise<MyProfile> {
    const { data } = await axios.patch(`${API_BASE_URL}/accounts/users/me/`, body, { headers: headers() })
    return normalise(data)
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await axios.post(
      `${API_BASE_URL}/accounts/users/change-password/`,
      { current_password: currentPassword, new_password: newPassword },
      { headers: headers() },
    )
  },
}
