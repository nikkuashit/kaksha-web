/**
 * Signup API Service
 * Public self-serve organization onboarding + interactive demo login.
 */

import axios from 'axios'
import type { LoginResponse } from './authService'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface SignupPayload {
  first_name: string
  last_name: string
  email: string
  username: string
  password: string
  organization_name: string
  slug: string
  school_name: string
  address_line1: string
  city: string
  state: string
  postal_code: string
  plan_slug?: string
  /** How teachers take attendance; the API defaults to 'daily'. */
  attendance_mode?: 'daily' | 'period'
  /** Key of an active notification plan (see /tenants/pricing/public/); omitted = none. */
  notification_tier?: string
  /** Mobile number and the two proofs from confirmCode(); only when the API requires verification. */
  phone?: string
  email_verification?: string
  phone_verification?: string
}

export type VerifyChannel = 'email' | 'phone'

export interface SignupConfig {
  verification_required: boolean
  code_length: number
  code_expires_in: number
  resend_after: number
}

export interface CodeSent {
  expires_in: number
  resend_after: number
}

export interface SignupResponse extends LoginResponse {
  organization: {
    id: string
    name: string
    slug: string
  }
}

export interface DemoLoginResponse extends LoginResponse {
  organization: {
    id: string
    name: string
    slug: string
  }
  is_demo: true
  role?: string
  demo_expires?: string | null
}

class SignupService {
  /** Whether the form must ask for verification codes. */
  async getConfig(): Promise<SignupConfig> {
    const response = await axios.get(`${API_BASE_URL}/tenants/signup/config/`)
    return response.data
  }

  /** Sends a one-time code. Rejects with the API's reason ({detail}); a 429 carries a Retry-After header. */
  async requestCode(channel: VerifyChannel, target: string): Promise<CodeSent> {
    const response = await axios.post(`${API_BASE_URL}/tenants/signup/code/`, { channel, target })
    return response.data
  }

  /** Checks a code and returns the token that proves it (given back to signup()). */
  async confirmCode(channel: VerifyChannel, target: string, code: string): Promise<string> {
    const response = await axios.post(`${API_BASE_URL}/tenants/signup/code/confirm/`, { channel, target, code })
    return response.data.token
  }

  async signup(payload: SignupPayload): Promise<SignupResponse> {
    const response = await axios.post(`${API_BASE_URL}/tenants/signup/`, payload)
    return response.data
  }

  /** `role` is principal | teacher | parent | student (the API defaults to principal). */
  async demoLogin(role?: string): Promise<DemoLoginResponse> {
    const response = await axios.post(`${API_BASE_URL}/tenants/demo-login/`, role ? { role } : {})
    return response.data
  }
}

export const signupService = new SignupService()
