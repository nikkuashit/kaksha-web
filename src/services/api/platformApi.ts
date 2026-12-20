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

/** Small helpers so each console area can add its calls in a few lines. Every call carries the sign-in token. */
export const http = {
  async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
    const clean = Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== ''))
    const { data } = await axios.get(`${BASE}${path}`, { headers: headers(), params: clean })
    return data as T
  },
  async post<T>(path: string, body: unknown = {}): Promise<T> {
    const { data } = await axios.post(`${BASE}${path}`, body, { headers: headers() })
    return data as T
  },
  async patch<T>(path: string, body: unknown): Promise<T> {
    const { data } = await axios.patch(`${BASE}${path}`, body, { headers: headers() })
    return data as T
  },
  async del<T>(path: string): Promise<T> {
    const { data } = await axios.delete(`${BASE}${path}`, { headers: headers() })
    return data as T
  },
}

export interface Page<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface AuditRow {
  id: string
  created_at: string
  person: string
  role: string
  action: string
  detail: string
  object_type: string
  object_repr: string
  school: string
  ip_address: string | null
  before: Record<string, unknown>
  after: Record<string, unknown>
}

export interface AuditFilters {
  person?: string
  action?: string
  search?: string
  date_from?: string
  date_to?: string
  page?: number
}

export interface Overview {
  schools?: {
    total: number
    active_schools: number
    by_state: Record<string, number>
    students: number
    new_last_30_days: number
    trials_ending_soon: { id: string; name: string; slug: string; ends: string }[]
  }
  tickets?: { open: number; waiting_for_school: number; unassigned: number; overdue: number; urgent: number }
  usage?: { period: string; by_channel: Record<string, { messages: number; cost: string }>; total_cost: string }
}

export interface SearchHit {
  type: string
  id: string
  title: string
  subtitle: string
  href: string
}

export interface SubscriptionInfo {
  plan: string
  status: string
  trial_end: string | null
  start: string
  end: string
  custom_price: string | null
}

export interface SchoolRow {
  id: string
  name: string
  slug: string
  city: string
  state: string
  email: string
  is_active: boolean
  created_at: string
  subscription: SubscriptionInfo | null
  students: number
  last_admin_login: string | null
}

export interface SchoolAdmin {
  user_id: number
  name: string
  username: string
  email: string
  is_active: boolean
  last_login: string | null
  must_change_password: boolean
}

export interface SchoolDetail {
  id: string
  name: string
  slug: string
  email: string
  phone: string
  city: string
  state: string
  is_active: boolean
  created_at: string
  group: string
  subscription: SubscriptionInfo | null
  counts: { students: number; staff: number; admins: number }
  admins: SchoolAdmin[]
  health?: { hub_enabled: boolean; admins_never_signed_in: number; last_admin_login: string | null }
  features?: Record<string, boolean>
  feature_overrides?: Record<string, boolean>
}

export interface SchoolFilters {
  q?: string
  state?: string
  page?: number
}

export type TicketStatus = 'open' | 'pending' | 'solved' | 'closed'
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent'
export const TICKET_STATUSES: TicketStatus[] = ['open', 'pending', 'solved', 'closed']
export const TICKET_PRIORITIES: TicketPriority[] = ['low', 'normal', 'high', 'urgent']

export interface TicketRow {
  id: number
  number: string
  subject: string
  category: string
  priority: TicketPriority
  status: TicketStatus
  school: string
  school_id: string
  requester: string
  assignee: string | null
  created_at: string
  updated_at: string
  due_at: string | null
  first_response_at: string | null
  overdue: boolean
}

export interface TicketMessageRow {
  id: number
  kind: 'school' | 'staff' | 'note'
  author: string
  body: string
  created_at: string
}

export interface TicketDetail extends TicketRow {
  requester_email: string
  messages: TicketMessageRow[]
}

export interface TicketFilters {
  status?: string
  priority?: string
  assignee?: string
  q?: string
  page?: number
}

export interface LookInSessionInfo {
  id: number
  school: { id: string; name: string; slug: string }
  reason: string
  started_at: string
  expires_at: string
}

export type LeadStatus = 'new' | 'contacted' | 'demo_booked' | 'trial' | 'won' | 'lost'
export const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'demo_booked', 'trial', 'won', 'lost']
export const LEAD_SOURCES = ['website', 'referral', 'event', 'call', 'other'] as const

export interface Lead {
  id: number
  school_name: string
  contact_name: string
  phone: string
  email: string
  city: string
  students_estimate: number | null
  source: string
  status: LeadStatus
  owner: string | null
  follow_up_on: string | null
  follow_up_due: boolean
  lost_reason: string
  school_id: string | null
  created_at: string
  last_contacted_at: string | null
  /** What happened to the team's email alert for a website lead; null for other sources. */
  alert?: 'sent' | 'failed' | 'off' | null
}

export interface EmailTestStage {
  stage: 'config' | 'dns' | 'connect' | 'tls' | 'login' | 'send'
  ok: boolean
  detail: string
}

export interface EmailTestResult {
  ok: boolean
  to: string
  /** The settings in use. The password is only ever reported as set or not. */
  config: { host: string; port: number | null; user: string; password_set: boolean; from_email: string }
  stages: EmailTestStage[]
}

export interface LeadActivity {
  id: number
  kind: 'note' | 'call' | 'email' | 'status' | 'web'
  author: string
  body: string
  created_at: string
}

export interface LeadDetail extends Lead {
  activities: LeadActivity[]
}

export interface LeadFilters {
  status?: string
  owner?: string
  due?: string
  q?: string
  page?: number
}

export interface NewLead {
  school_name: string
  contact_name?: string
  phone?: string
  email?: string
  city?: string
  students_estimate?: number | null
  source?: string
  notes?: string
}

export interface Funnel {
  leads: { by_status: Record<string, number>; total: number; win_rate_percent: number | null; follow_ups_due: number }
  onboarding: { step: string; schools: number; percent: number }[]
  stuck: { id: string; name: string; city: string; days: number }[]
}

export interface TrialRow {
  id: string
  name: string
  city: string
  plan: string
  trial_end: string | null
  days_left: number | null
  students: number
}

export interface SubscriptionRow {
  id: string
  school: string
  school_id: string
  plan: string
  status: string
  students: number
  monthly: string
  trial_end: string | null
  end: string
  custom_price: string | null
  last_invoice: { number: string; status: string; total: string; overdue: boolean } | null
}

export type InvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue' | 'cancelled'

export interface InvoiceRow {
  id: string
  number: string
  school: string
  school_id: string
  period: string
  amount: string
  tax: string
  total: string
  status: InvoiceStatus
  invoice_date: string
  due_date: string
  paid_date: string | null
  overdue: boolean
  payment_method: string
  transaction_id: string
}

export interface InvoiceLine {
  kind: string
  label: string
  quantity: string
  unit_price: string | null
  amount: string
}

export interface InvoiceDetail extends InvoiceRow {
  notes: string
  lines: InvoiceLine[]
  gst_rate: string
  gst: { label: string; amount: string }[]
}

export interface InvoiceFilters {
  status?: string
  q?: string
  school?: string
  page?: number
}

export interface Revenue {
  year: string
  months: { month: string; invoices: number; amount: string; tax: string; total: string }[]
  totals: { received: string; gst_collected: string; outstanding: string; overdue: string; overdue_count: number }
}

export interface UsageCost {
  period: string
  total_cost: string
  total_billed: string
  results: { school: string; school_id: string; messages: number; cost: string; billed: string; margin: string; by_channel: Record<string, { messages: number; cost: string }> }[]
}

export interface BillingState {
  enforced: boolean
  schools: number
  paying_schools: number
  monthly_total: string
  base_price: string
  gst_rate: string
}

export interface Dashboard {
  mrr: string
  arr: string
  paying_schools: number
  arpa: string
  new: { schools: number; mrr: string }
  churn: { schools: number; mrr: string; rate_percent: number; window_days: number }
  net_new_mrr: string
  trials: { open: number; converted_last_30_days: number }
  billing_enforced: boolean
  trend: { month: string; received: string; invoices: number }[]
}

export type CampaignAudience = 'all' | 'trial' | 'active' | 'ended'

export interface Campaign {
  id: number
  name: string
  subject: string
  body: string
  audience: CampaignAudience
  status: 'draft' | 'sent'
  created_at: string
  sent_at: string | null
  sent_count: number
  failed_count: number
  skipped_count: number
}

export interface CampaignPreview {
  count: number
  skipped_opted_out: number
  too_many: boolean
  limit: number
  sample: string[]
  subject: string
  text: string
}

export interface Article {
  id: number
  title: string
  slug: string
  category: string
  sort_order: number
  published: boolean
  updated_at: string
  body?: string
}

/** Fetches a file with the sign-in token and returns it as a Blob (a plain link cannot carry the token). */
async function blob(path: string, params?: Record<string, string>): Promise<Blob> {
  const { data } = await axios.get(`${BASE}${path}`, { headers: headers(), params, responseType: 'blob' })
  return data as Blob
}

export const platformApi = {
  dashboard: () => http.get<Dashboard>('/dashboard/'),
  campaigns: (page = 1) => http.get<Page<Campaign>>('/campaigns/', { page }),
  createCampaign: (body: { name: string; subject: string; body: string; audience: CampaignAudience }) => http.post<Campaign>('/campaigns/', body),
  deleteCampaign: (id: number) => http.del<void>(`/campaigns/${id}/`),
  previewCampaign: (id: number) => http.get<CampaignPreview>(`/campaigns/${id}/preview/`),
  sendCampaign: (id: number) => http.post<Campaign>(`/campaigns/${id}/send/`, { confirm: true }),
  articles: (q?: string) => http.get<Page<Article>>('/articles/', { q }),
  article: (id: number) => http.get<Article>(`/articles/${id}/`),
  createArticle: (body: { title: string; body: string; category?: string; published?: boolean }) => http.post<Article>('/articles/', body),
  updateArticle: (id: number, body: Record<string, unknown>) => http.patch<Article>(`/articles/${id}/`, body),
  deleteArticle: (id: number) => http.del<void>(`/articles/${id}/`),
  subscriptions: (f: { q?: string; state?: string; page?: number }) => http.get<Page<SubscriptionRow> & { billing_enforced: boolean }>('/subscriptions/', { ...f }),
  invoices: (f: InvoiceFilters) => http.get<Page<InvoiceRow>>('/invoices/', { ...f }),
  invoice: (id: string) => http.get<InvoiceDetail>(`/invoices/${id}/`),
  createInvoice: (body: { school_id: string; period?: string; due_days?: number; notes?: string }) => http.post<InvoiceDetail>('/invoices/', body),
  payInvoice: (id: string, body: { payment_method: string; transaction_id?: string; paid_date?: string }) => http.patch<InvoiceDetail>(`/invoices/${id}/`, { action: 'paid', ...body }),
  cancelInvoice: (id: string) => http.patch<InvoiceDetail>(`/invoices/${id}/`, { action: 'cancel' }),
  sendInvoice: (id: string) => http.post<{ sent_to: number }>(`/invoices/${id}/send/`, {}),
  invoicePdf: (id: string) => blob(`/invoices/${id}/pdf/`),
  revenue: (year?: string) => http.get<Revenue>('/reports/revenue/', { year }),
  revenueCsv: (year: string) => blob('/reports/revenue/', { year, export: 'csv' }),
  usageCost: (period?: string) => http.get<UsageCost>('/usage-cost/', { period }),
  billing: () => http.get<BillingState>('/billing/'),
  setBilling: (enforced: boolean, confirm = false) => http.patch<BillingState>('/billing/', { enforced, confirm }),
  leads: (filters: LeadFilters) => http.get<Page<Lead>>('/leads/', { ...filters }),
  lead: (id: number | string) => http.get<LeadDetail>(`/leads/${id}/`),
  createLead: (body: NewLead) => http.post<LeadDetail>('/leads/', body),
  updateLead: (id: number, body: Record<string, unknown>) => http.patch<LeadDetail>(`/leads/${id}/`, body),
  addLeadActivity: (id: number, kind: 'note' | 'call' | 'email', body: string) => http.post<LeadDetail>(`/leads/${id}/activities/`, { kind, body }),
  funnel: () => http.get<Funnel>('/funnel/'),
  trials: () => http.get<{ results: TrialRow[] }>('/trials/'),
  extendTrial: (schoolId: string, days: number) => http.post<{ id: string; trial_end: string }>(`/trials/${schoolId}/extend/`, { days }),
  startLookIn: (schoolId: string, reason: string) => http.post<LookInSessionInfo>(`/schools/${schoolId}/look-in/`, { reason }),
  endLookIn: () => http.post<{ ended: number }>('/look-in/end/', {}),
  tickets: (filters: TicketFilters) => http.get<Page<TicketRow>>('/tickets/', { ...filters }),
  ticket: (id: number | string) => http.get<TicketDetail>(`/tickets/${id}/`),
  updateTicket: (id: number, body: Partial<{ status: TicketStatus; priority: TicketPriority; assignee: string | null }>) =>
    http.patch<TicketDetail>(`/tickets/${id}/`, body),
  addTicketMessage: (id: number, body: string, kind: 'reply' | 'note') => http.post<TicketDetail>(`/tickets/${id}/messages/`, { body, kind }),
  assignees: () => http.get<{ results: { username: string; name: string; role: string }[] }>('/tickets/assignees/'),
  schools: (filters: SchoolFilters) => http.get<Page<SchoolRow>>('/schools/', { ...filters }),
  school: (id: string) => http.get<SchoolDetail>(`/schools/${id}/`),
  setFeatures: (id: string, features: Record<string, boolean | null>) =>
    http.patch<{ features: Record<string, boolean>; feature_overrides: Record<string, boolean> }>(`/schools/${id}/features/`, { features }),
  resetSchoolAdmin: (id: string, userId: number) =>
    http.post<{ username: string; temporary_password: string }>(`/schools/${id}/reset-admin-password/`, { user_id: userId }),
  overview: () => http.get<Overview>('/overview/'),
  search: (q: string) => http.get<{ results: SearchHit[] }>('/search/', { q }),
  audit: (filters: AuditFilters) => http.get<Page<AuditRow>>('/audit/', { ...filters }),
  async settings(): Promise<{ signup_verification: SignupVerificationState }> {
    const { data } = await axios.get(`${BASE}/settings/`, { headers: headers() })
    return data
  },
  async testEmail(to?: string): Promise<EmailTestResult> {
    const { data } = await axios.post(`${BASE}/settings/test-email/`, to ? { to } : {}, { headers: headers() })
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
