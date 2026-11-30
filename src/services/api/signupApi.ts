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
}

class SignupService {
  async signup(payload: SignupPayload): Promise<SignupResponse> {
    const response = await axios.post(`${API_BASE_URL}/tenants/signup/`, payload)
    return response.data
  }

  async demoLogin(): Promise<DemoLoginResponse> {
    const response = await axios.post(`${API_BASE_URL}/tenants/demo-login/`, {})
    return response.data
  }
}

export const signupService = new SignupService()
