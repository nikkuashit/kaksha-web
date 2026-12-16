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
