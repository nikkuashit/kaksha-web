import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { computeQuote, DEFAULT_MATH_CONFIG } from '../../lib/pricingMath'
import type {
  ModulePrice, NotificationTier, OrganizationQuote, PricingConfig, PublicPricing, Quote,
} from '../../services/api/pricingApi'

export const API = 'http://localhost:8000'

export function renderWithClient(ui: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return { queryClient, ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>) }
}

export const CONFIG: PricingConfig = {
  base_price_per_student_month: '10.00', gst_rate: '0.1800', gst_cap: '50.00', currency: 'INR',
  minimum_monthly: '0.00', annual_discount_percent: '0.00', rounding: 'none', billing_enforced: false,
  updated_by_name: 'root', updated_at: '2026-12-16T00:00:00Z',
}

export const MODULES: ModulePrice[] = [
  { id: 'm1', feature_key: 'transport', label: 'Transport', price_per_student_month: '2.00', is_core: false, sort_order: 0, active: true },
  { id: 'm2', feature_key: 'hr', label: 'HR and payroll', price_per_student_month: '3.00', is_core: false, sort_order: 10, active: true },
]

const tier = (key: string, label: string, price: number, over = 0): NotificationTier => ({
  id: `t-${key}`, key, label, price_per_student_month: String(price),
  whatsapp_included_per_student: key === 'none' ? '0' : '3', sms_included_per_student: key === 'none' ? '0' : '2',
  voice_minutes_included_per_student: key === 'none' ? '0' : '0.1',
  whatsapp_overage_rate: String(over), sms_overage_rate: key === 'none' ? '0' : '0.22',
  voice_overage_rate_per_minute: key === 'none' ? '0' : '1.25', sort_order: 0, active: true,
})
export const TIERS: NotificationTier[] = [tier('none', 'No notifications add-on', 0), tier('standard', 'Standard', 4, 0.35)]

/** A quote computed with the tested local maths (same numbers as the API golden tests). */
export function quoteFor(students = 100, extra: Parameters<typeof computeQuote>[0] extends infer T ? Partial<T> : never = {}): Quote {
  return computeQuote({ studentCount: students, config: DEFAULT_MATH_CONFIG, period: '2026-12', ...extra })
}

export function orgQuote(over: Partial<OrganizationQuote> = {}): OrganizationQuote {
  const q = computeQuote({
    studentCount: 100, config: DEFAULT_MATH_CONFIG, period: '2026-12',
    modules: [{ feature_key: 'transport', label: 'Transport', price: 2 }],
    tier: { ...TIERS[1], price_per_student_month: 4 },
    usage: { whatsapp: 450, sms: 50, voice: 2, push: 12, in_app: 30 },
  })
  return {
    ...q,
    organization: { id: 'o1', name: 'Demo School', slug: 'demo' },
    plan: { name: 'Standard', status: 'active', notification_tier: { key: 'standard', label: 'Standard' }, custom_price_per_student: null },
    features: { transport: true, hr: false, notifications: true, notify_whatsapp: true, notify_sms: true, notify_voice: true },
    modules: [
      { feature_key: 'transport', label: 'Transport', price_per_student_month: 2, is_core: false, enabled: true },
      { feature_key: 'hr', label: 'HR and payroll', price_per_student_month: 3, is_core: false, enabled: false },
    ],
    ...over,
  }
}

export const PUBLIC: PublicPricing = {
  currency: 'INR', base_price_per_student_month: 10, gst_rate: 0.18, gst_cap: 50, minimum_monthly: 0,
  annual_discount_percent: 0, billing_active: false,
  modules: [{ feature_key: 'transport', label: 'Transport', price_per_student_month: 2 }],
  tiers: [
    { key: 'none', label: 'None', price_per_student_month: 0, whatsapp_included_per_student: 0, sms_included_per_student: 0,
      voice_minutes_included_per_student: 0, whatsapp_overage_rate: 0, sms_overage_rate: 0, voice_overage_rate_per_minute: 0 },
    { key: 'basic', label: 'Basic', price_per_student_month: 2, whatsapp_included_per_student: 1, sms_included_per_student: 1,
      voice_minutes_included_per_student: 0, whatsapp_overage_rate: 0.4, sms_overage_rate: 0.25, voice_overage_rate_per_minute: 1.5 },
  ],
}
