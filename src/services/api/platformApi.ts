/**
 * Company console API (kaksha-api, /platform/). Every call needs a capability; the API refuses the rest (403).
 *
 *   GET   me/                          {role, role_label, capabilities, everything, must_change_password, ...}
 *   GET   team/                        {results: [member], assignable_roles}   needs team.read (owner)
 *   POST  team/                        create; the answer carries `temporary_password` ONCE   needs team.write
 *   PATCH team/<id>/                   {role?, is_active?, first_name?, last_name?}
 *   POST  team/<id>/reset-password/    new `temporary_password` (shown once)
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/platform`

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type PlatformRole = 'owner' | 'sales' | 'accounts' | 'support' | 'analyst'

export interface PlatformMe {
  username: string
  email: string
  first_name: string
  last_name: string
  role: PlatformRole
  role_label: string
  capabilities: string[]
  everything: boolean
  must_change_password: boolean
}

export interface TeamMember {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  role: PlatformRole
  role_label: string
  is_active: boolean
  must_change_password: boolean
  is_owner: boolean
  last_login: string | null
  created_at: string
}

export interface NewMember {
  username: string
  email: string
  first_name: string
  last_name: string
  role: string
}

export interface TeamList {
  results: TeamMember[]
  assignable_roles: { key: Exclude<PlatformRole, 'owner'>; label: string }[]
}

/** True when the signed-in person may use a capability ("*" means every one). */
export function can(me: Pick<PlatformMe, 'capabilities' | 'everything'> | undefined, capability: string): boolean {
  return Boolean(me && (me.everything || me.capabilities.includes(capability)))
}

export interface ReadinessCheck {
  key: string
  label: string
  ok: boolean
  detail: string
}

export interface SignupVerificationState {
  enabled: boolean
  source: 'switch' | 'environment'
  sms_text_confirmed: boolean
  checks: ReadinessCheck[]
  can_enable: boolean
  sms_text: string
  updated_by: string
}

export const platformApi = {
  async settings(): Promise<{ signup_verification: SignupVerificationState }> {
    const { data } = await axios.get(`${BASE}/settings/`, { headers: headers() })
    return data
  },
  async setSignupVerification(enabled: boolean, confirmSmsText = false): Promise<{ signup_verification: SignupVerificationState }> {
    const { data } = await axios.patch(`${BASE}/settings/`, { signup_verification: enabled, confirm_sms_text: confirmSmsText }, { headers: headers() })
    return data
  },
  async me(): Promise<PlatformMe> {
    const { data } = await axios.get(`${BASE}/me/`, { headers: headers() })
    return data
  },
  async team(): Promise<TeamList> {
    const { data } = await axios.get(`${BASE}/team/`, { headers: headers() })
    return data
  },
  async addMember(body: NewMember): Promise<TeamMember & { temporary_password: string }> {
    const { data } = await axios.post(`${BASE}/team/`, body, { headers: headers() })
    return data
  },
  async updateMember(id: string, body: Partial<Pick<TeamMember, 'role' | 'is_active' | 'first_name' | 'last_name'>>): Promise<TeamMember> {
    const { data } = await axios.patch(`${BASE}/team/${id}/`, body, { headers: headers() })
    return data
  },
  async resetPassword(id: string): Promise<TeamMember & { temporary_password: string }> {
    const { data } = await axios.post(`${BASE}/team/${id}/reset-password/`, {}, { headers: headers() })
    return data
  },
}
