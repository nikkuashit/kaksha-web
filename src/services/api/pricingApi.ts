/**
 * Pricing API (dynamic subscription pricing: modules x notification tier x students).
 *
 * - super_admin: /tenants/pricing/config|modules|notification-tiers|preview, org quote and
 *   subscription-pricing
 * - school admin: /tenants/my-organization/quote/
 * - public: /tenants/pricing/public/ (signup page)
 * Money values arrive as JSON numbers (rupees). The maths is done by the API; the local helper in
 * lib/pricingMath.ts only exists for offline previews and is tested against the API golden numbers.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type RoundingRule = 'none' | 'nearest_rupee' | 'up_rupee'
export type MeteredChannel = 'whatsapp' | 'sms' | 'voice'
export type UsageChannel = MeteredChannel | 'in_app' | 'push'

export type QuoteLineKind =
  | 'base' | 'module' | 'notification_tier' | 'custom_rate' | 'overage'
  | 'annual_discount' | 'minimum_adjustment' | 'gst' | 'rounding'

export interface QuoteLine {
  kind: QuoteLineKind
  key: string
  label: string
  quantity: number | null
  unit_price: number | null
  amount: number
  capped?: boolean
}

export interface UsageRow {
  used: number
  /** Allowance for the whole school (per-student allowance x students); null when unlimited. */
  included: number | null
  overage_units: number
  overage_amount: number
  rate?: number
  unlimited: boolean
}

export interface Quote {
  period: string | null
  currency: string
  student_count: number
  billing_cycle: 'monthly' | 'annual'
  per_student_rate: number
  lines: QuoteLine[]
  subtotal: number
  gst_rate: number
  gst_cap: number | null
  gst_amount: number
  gst_capped: boolean
  total: number
  would_be_payable: number
  amount_payable: number
  billing_enforced: boolean
  usage?: Record<UsageChannel, UsageRow>
  notes: string[]
  annual_equivalent?: number
}

export interface OrganizationQuote extends Quote {
  organization: { id: string; name: string; slug: string }
  plan: {
    name: string | null
    status: string | null
    notification_tier: { key: string; label: string } | null
    custom_price_per_student: number | null
  }
  features: Record<string, boolean>
  modules: { feature_key: string; label: string; price_per_student_month: number; is_core: boolean; enabled: boolean }[]
}

export interface PricingConfig {
  base_price_per_student_month: number | string
  /** A fraction: 0.18 means 18%. */
  gst_rate: number | string
  gst_cap: number | string | null
  currency: string
  minimum_monthly: number | string
  annual_discount_percent: number | string
  rounding: RoundingRule
  billing_enforced: boolean
  updated_by_name?: string | null
  updated_at?: string
}

export interface ModulePrice {
  id: string
  feature_key: string
  label: string
  price_per_student_month: number | string
  is_core: boolean
  sort_order: number
  active: boolean
}

export interface NotificationTier {
  id: string
  key: string
  label: string
  price_per_student_month: number | string
  whatsapp_included_per_student: number | string
  sms_included_per_student: number | string
  voice_minutes_included_per_student: number | string
  whatsapp_overage_rate: number | string
  sms_overage_rate: number | string
  voice_overage_rate_per_minute: number | string
  sort_order: number
  active: boolean
}

export type NewNotificationTier = Omit<NotificationTier, 'id'>

export interface PublicPricing {
  currency: string
  base_price_per_student_month: number
  gst_rate: number
  gst_cap: number | null
  minimum_monthly: number
  annual_discount_percent: number
  billing_active: boolean
  modules: { feature_key: string; label: string; price_per_student_month: number }[]
  tiers: Omit<NotificationTier, 'id' | 'sort_order' | 'active'>[]
  quote?: Quote
}

export interface PreviewInput {
  students: number
  /** null = every priced module. */
  modules: string[] | null
  tier: string | null
  custom_price_per_student?: number | null
  usage?: Partial<Record<UsageChannel, number>>
  annual?: boolean
}

const list = <T,>(data: unknown): T[] =>
  Array.isArray(data) ? (data as T[]) : (((data as { results?: T[] })?.results ?? []))

class PricingService {
  private h() {
    return { headers: getAuthHeaders() }
  }

  async getConfig(): Promise<PricingConfig> {
    return (await axios.get(`${API_BASE_URL}/tenants/pricing/config/`, this.h())).data
  }
  async updateConfig(patch: Partial<PricingConfig>): Promise<PricingConfig> {
    return (await axios.patch(`${API_BASE_URL}/tenants/pricing/config/`, patch, this.h())).data
  }

  async getModules(): Promise<ModulePrice[]> {
    return list<ModulePrice>((await axios.get(`${API_BASE_URL}/tenants/pricing/modules/`, this.h())).data)
  }
  async updateModule(id: string, patch: Partial<ModulePrice>): Promise<ModulePrice> {
    return (await axios.patch(`${API_BASE_URL}/tenants/pricing/modules/${id}/`, patch, this.h())).data
  }

  async getTiers(): Promise<NotificationTier[]> {
    return list<NotificationTier>((await axios.get(`${API_BASE_URL}/tenants/pricing/notification-tiers/`, this.h())).data)
  }
  async createTier(body: NewNotificationTier): Promise<NotificationTier> {
    return (await axios.post(`${API_BASE_URL}/tenants/pricing/notification-tiers/`, body, this.h())).data
  }
  async updateTier(id: string, patch: Partial<NotificationTier>): Promise<NotificationTier> {
    return (await axios.patch(`${API_BASE_URL}/tenants/pricing/notification-tiers/${id}/`, patch, this.h())).data
  }

  async preview(input: PreviewInput): Promise<Quote> {
    return (await axios.post(`${API_BASE_URL}/tenants/pricing/preview/`, input, this.h())).data
  }

  async getPublicPricing(query?: { students?: number; tier?: string | null; modules?: string[]; annual?: boolean }): Promise<PublicPricing> {
    const params: Record<string, string> = {}
    if (query?.students !== undefined) {params.students = String(query.students)}
    if (query?.tier) {params.tier = query.tier}
    if (query?.modules) {params.modules = query.modules.join(',')}
    if (query?.annual) {params.annual = '1'}
    return (await axios.get(`${API_BASE_URL}/tenants/pricing/public/`, { params })).data
  }

  async getOrganizationQuote(organizationId: string, period?: string): Promise<OrganizationQuote> {
    return (await axios.get(`${API_BASE_URL}/tenants/organizations/${organizationId}/quote/`, {
      ...this.h(), params: period ? { period } : undefined,
    })).data
  }
  async updateSubscriptionPricing(
    organizationId: string,
    body: { notification_tier?: string | null; custom_price_per_student?: number | null },
  ): Promise<OrganizationQuote> {
    return (await axios.patch(`${API_BASE_URL}/tenants/organizations/${organizationId}/subscription-pricing/`, body, this.h())).data
  }
  async getMyQuote(period?: string): Promise<OrganizationQuote> {
    return (await axios.get(`${API_BASE_URL}/tenants/my-organization/quote/`, {
      ...this.h(), params: period ? { period } : undefined,
    })).data
  }
}

export const pricingService = new PricingService()
