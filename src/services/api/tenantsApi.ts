/**
 * Tenants API Service
 * Platform-level Organization/School management (super_admin only)
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface School {
  id: string
  name: string
  email: string
  phone: string
  city: string
  state: string
  is_active: boolean
}

export interface SubscriptionPlan {
  id: string
  name: string
  slug: string
  price: number
  billing_period: string
  features: Record<string, boolean>
}

export interface Subscription {
  id: string
  status: string
  start_date: string
  end_date: string
  plan: SubscriptionPlan
}

export interface Organization {
  id: string
  name: string
  slug: string
  domain: string | null
  email: string
  phone: string
  is_active: boolean
  is_verified: boolean
  school: School | null
  subscription: Subscription | null
  /** Id of the school group (chain) this school belongs to, or null (the API sends the bare id). */
  group?: string | number | null
  /** Name of that group, for display. */
  group_name?: string | null
  created_at: string
}

export interface CreateOrganizationPayload {
  name: string
  slug: string
  email: string
  phone?: string
  school_name: string
  school_email: string
  school_phone: string
  address_line1: string
  city: string
  state: string
  postal_code: string
}

export interface PricingBreakdown {
  student_count: number
  price_per_student: number
  subtotal: number
  gst_rate: number
  gst_amount: number
  max_gst: number
  calculated_total: number
  amount_payable: number
  billing_enabled: boolean
  /** Itemised quote (base, modules, notification plan, overage, GST). */
  breakdown?: import('./pricingApi').Quote
}

export type FeatureKey =
  | 'transport' | 'hr' | 'library' | 'inventory' | 'visitors'
  | 'id_cards' | 'report_cards' | 'communications' | 'certificates'
  | 'workflows' | 'timetable' | 'reports'
  | 'notifications' | 'notify_whatsapp' | 'notify_sms' | 'notify_voice'

export interface MyOrganizationResponse {
  organization: Organization
  features: Record<FeatureKey, boolean>
  pricing: PricingBreakdown
  group?: { id: string | number; name: string; slug?: string } | null
  /** True when a group_admin is looking at this school through X-Org-Slug */
  acting_as_group_admin?: boolean
}

class TenantsService {
  async getOrganizations(): Promise<Organization[]> {
    const response = await axios.get(`${API_BASE_URL}/tenants/organizations/`, {
      headers: getAuthHeaders(),
    })
    const data = response.data
    return Array.isArray(data) ? data : data.results || []
  }

  async createOrganization(payload: CreateOrganizationPayload): Promise<Organization> {
    const response = await axios.post(`${API_BASE_URL}/tenants/organizations/`, payload, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async getOrganizationPricing(organizationId: string): Promise<PricingBreakdown> {
    const response = await axios.get(
      `${API_BASE_URL}/tenants/organizations/${organizationId}/pricing/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /** Any authenticated user (not just super_admin) - their own org's info/features/pricing. */
  async getMyOrganization(): Promise<MyOrganizationResponse> {
    const response = await axios.get(`${API_BASE_URL}/tenants/my-organization/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async getOrganizationFeatures(organizationId: string): Promise<OrganizationFeatures> {
    const response = await axios.get(`${API_BASE_URL}/tenants/organizations/${organizationId}/features/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  /** Set (true/false) or clear (null) this school's own switch; the shared plan is not changed. */
  async setOrganizationFeatures(
    organizationId: string,
    features: Record<string, boolean | null>,
  ): Promise<OrganizationFeatures> {
    const response = await axios.patch(
      `${API_BASE_URL}/tenants/organizations/${organizationId}/features/`,
      { features },
      { headers: getAuthHeaders() },
    )
    return response.data
  }

  async updatePlanFeatures(planId: string, features: Record<string, boolean>): Promise<SubscriptionPlan> {
    const response = await axios.patch(
      `${API_BASE_URL}/tenants/plans/${planId}/`,
      { features },
      { headers: getAuthHeaders() }
    )
    return response.data
  }
}

export interface OrganizationFeatures {
  features: Record<string, boolean>
  plan_features: Record<string, boolean>
  overrides: Record<string, boolean>
  subscription_status: string
}

export const tenantsService = new TenantsService()
