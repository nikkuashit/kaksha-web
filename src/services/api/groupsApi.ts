/**
 * Groups API (school chains).
 *
 * - group_admin (owner/viewer): /groups/mine/, /groups/<id>/dashboard|billing|reports|schools
 * - super_admin: /tenants/groups/... (create groups, attach/detach schools, manage members)
 *
 * Group endpoints are group-scoped, not school-scoped; the shared axios
 * interceptor still attaches the bearer token (and X-Org-Slug when set).
 */

import axios from 'axios'
import { downloadFile } from '../../lib/downloadPdf'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type GroupId = string | number
export type GroupRole = 'owner' | 'viewer'

// ---------------------------------------------------------------------------
// Group admin: my groups
// ---------------------------------------------------------------------------

export interface GroupSchool {
  id: string | number
  slug: string
  name: string
  short_name?: string
  location?: string
  is_active: boolean
  subscription_status?: string | null
  student_count?: number
}

export interface MyGroup {
  id: GroupId
  name: string
  slug: string
  role: GroupRole
  schools: GroupSchool[]
}

export interface MyGroupsResponse {
  groups: MyGroup[]
}

// ---------------------------------------------------------------------------
// Dashboard / billing / reports
// ---------------------------------------------------------------------------

export interface GroupDashboardTotals {
  schools: number
  students: number
  staff: number
  fees_billed: number
  fees_collected: number
  fees_outstanding: number
  attendance_percent_today: number | null
  chronic_absent_students: number
}

export interface GroupDashboardSchool {
  slug: string
  name: string
  students: number
  staff: number
  attendance_percent_today: number | null
  sections_not_marked: number
  fees_billed: number
  fees_collected: number
  fees_outstanding: number
  collection_percent: number
  chronic_absent_students: number
  subscription_status: string | null
}

export interface GroupDashboard {
  group: { id: GroupId; name: string }
  generated_at: string
  totals: GroupDashboardTotals
  schools: GroupDashboardSchool[]
}

export interface GroupBillingRow {
  slug: string
  name: string
  student_count: number
  price_per_student: number
  subtotal: number
  gst_amount: number
  calculated_total: number
  amount_payable: number
  subscription_status?: string | null
  /** Modules + notification plan + usage overage (from the API's itemised `breakdown`). */
  addons_amount: number
  /** True when a special per-student price replaces the standard pricing for this school. */
  custom_price: boolean
}

export interface GroupBillingTotal {
  student_count: number
  subtotal: number
  gst_amount: number
  calculated_total: number
  amount_payable: number
  addons_amount: number
}

export interface GroupBilling {
  schools: GroupBillingRow[]
  total: GroupBillingTotal
}

export type GroupReportKind = 'students' | 'fees' | 'attendance'
export type GroupReportFormat = 'csv' | 'xlsx'

export const COPYABLE_ITEMS = [
  'fee_structures',
  'fee_heads',
  'grading',
  'holidays',
  'leave_policies',
  'settings',
  'receipt_template',
  'exam_types',
] as const
export type CopyableItem = (typeof COPYABLE_ITEMS)[number]

export interface CreateGroupSchoolPayload {
  name: string
  slug: string
  email: string
  phone?: string
  admin_username?: string
  admin_email: string
  clone_from?: string
  clone?: CopyableItem[]
}

export interface CreateGroupSchoolResponse {
  school?: { id?: string | number; slug: string; name: string }
  organization?: { id?: string | number; slug: string; name: string }
  /** Shown once; never retrievable again. */
  admin?: { username: string; password: string; email?: string }
  admin_credentials?: { username: string; password: string }
  credentials?: { username: string; password: string }
}

// ---------------------------------------------------------------------------
// super_admin
// ---------------------------------------------------------------------------

export interface GroupMember {
  id?: string | number
  username: string
  email?: string
  /** Display name from the API (full name, or the username when none is set). */
  name?: string
  first_name?: string
  last_name?: string
  role: GroupRole
}

export interface PlatformGroup {
  id: GroupId
  name: string
  slug: string
  school_count: number
  member_count?: number
  created_at?: string
  schools?: { id: string | number; slug: string; name: string }[]
  members?: GroupMember[]
}

export interface AddMemberPayload {
  username?: string
  new_user?: { username?: string; email: string; first_name?: string; last_name?: string }
  role: GroupRole
}

export interface AddMemberResponse extends Partial<GroupMember> {
  /** Only when a new user was created: shown once. */
  credentials?: { username: string; password: string; must_change_password?: boolean }
  password?: string
  generated_password?: string
}

function listOf<T>(data: unknown): T[] {
  if (Array.isArray(data)) {return data as T[]}
  const results = (data as { results?: T[] } | null)?.results
  return Array.isArray(results) ? results : []
}

const asText = (v: unknown): string => (typeof v === 'string' ? v : '')

const ADDON_KINDS = new Set(['module', 'notification_tier', 'overage'])

/** Sum of the add-on lines and whether a custom price is in force, from a school's `breakdown`. */
function addonsFrom(breakdown: unknown): { amount: number; custom: boolean } {
  const lines = ((breakdown as { lines?: { kind?: string; amount?: unknown }[] } | undefined)?.lines ?? [])
  let amount = 0
  let custom = false
  for (const l of lines) {
    if (l.kind && ADDON_KINDS.has(l.kind)) {amount += num(l.amount)}
    if (l.kind === 'custom_rate') {custom = true}
  }
  return { amount: Math.round(amount * 100) / 100, custom }
}

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Billing rows may arrive as `schools` or `rows`, the total as `total` or `totals`. */
export function normalizeBilling(data: unknown): GroupBilling {
  const d = (data ?? {}) as Record<string, unknown>
  const rows = (d.schools ?? d.rows ?? []) as Record<string, unknown>[]
  const t = (d.total ?? d.totals ?? {}) as Record<string, unknown>
  return {
    schools: rows.map((r) => {
      const addons = addonsFrom(r.breakdown)
      return {
      slug: asText(r.slug),
      name: asText(r.name) || asText(r.slug),
      student_count: num(r.student_count),
      price_per_student: num(r.price_per_student),
      subtotal: num(r.subtotal),
      gst_amount: num(r.gst_amount),
      calculated_total: num(r.calculated_total),
      amount_payable: num(r.amount_payable),
      subscription_status: (r.subscription_status as string | null | undefined) ?? null,
      addons_amount: addons.amount,
      custom_price: addons.custom,
    }}),
    total: {
      student_count: num(t.student_count),
      subtotal: num(t.subtotal),
      gst_amount: num(t.gst_amount),
      calculated_total: num(t.calculated_total),
      amount_payable: num(t.amount_payable),
      addons_amount: (() => {
        const k = ((t.breakdown as { by_kind?: Record<string, unknown> } | undefined)?.by_kind ?? {})
        return Math.round((num(k.module) + num(k.notification_tier) + num(k.overage)) * 100) / 100
      })(),
    },
  }
}

class GroupsService {
  async getMyGroups(): Promise<MyGroup[]> {
    const res = await axios.get<MyGroupsResponse>(`${API_BASE_URL}/groups/mine/`, { headers: getAuthHeaders() })
    return res.data?.groups ?? []
  }

  async getDashboard(groupId: GroupId): Promise<GroupDashboard> {
    const res = await axios.get<GroupDashboard>(`${API_BASE_URL}/groups/${groupId}/dashboard/`, {
      headers: getAuthHeaders(),
    })
    return res.data
  }

  async getBilling(groupId: GroupId): Promise<GroupBilling> {
    const res = await axios.get(`${API_BASE_URL}/groups/${groupId}/billing/`, { headers: getAuthHeaders() })
    return normalizeBilling(res.data)
  }

  /** Path of a report download (used with the authenticated blob download). */
  reportPath(groupId: GroupId, kind: GroupReportKind): string {
    return `/groups/${groupId}/reports/${kind}/`
  }

  /** Saves a report as csv/xlsx (bearer token in the header, never in the URL). */
  async downloadReport(groupId: GroupId, kind: GroupReportKind, format: GroupReportFormat): Promise<void> {
    await downloadFile(this.reportPath(groupId, kind), `group-${kind}.${format}`, { format })
  }

  async createSchool(groupId: GroupId, payload: CreateGroupSchoolPayload): Promise<CreateGroupSchoolResponse> {
    const res = await axios.post(`${API_BASE_URL}/groups/${groupId}/schools/`, payload, {
      headers: getAuthHeaders(),
    })
    return res.data
  }

  // super_admin ------------------------------------------------------------

  async listPlatformGroups(): Promise<PlatformGroup[]> {
    const res = await axios.get(`${API_BASE_URL}/tenants/groups/`, { headers: getAuthHeaders() })
    return listOf<PlatformGroup>(res.data)
  }

  async createPlatformGroup(payload: { name: string; slug?: string }): Promise<PlatformGroup> {
    const res = await axios.post(`${API_BASE_URL}/tenants/groups/`, payload, { headers: getAuthHeaders() })
    return res.data
  }

  async getPlatformGroup(id: GroupId): Promise<PlatformGroup> {
    const res = await axios.get(`${API_BASE_URL}/tenants/groups/${id}/`, { headers: getAuthHeaders() })
    return res.data
  }

  async updatePlatformGroup(id: GroupId, payload: { name?: string; slug?: string }): Promise<PlatformGroup> {
    const res = await axios.patch(`${API_BASE_URL}/tenants/groups/${id}/`, payload, { headers: getAuthHeaders() })
    return res.data
  }

  async deletePlatformGroup(id: GroupId): Promise<void> {
    await axios.delete(`${API_BASE_URL}/tenants/groups/${id}/`, { headers: getAuthHeaders() })
  }

  async attachSchool(id: GroupId, organizationSlug: string): Promise<void> {
    await axios.post(
      `${API_BASE_URL}/tenants/groups/${id}/attach/`,
      { organization: organizationSlug },
      { headers: getAuthHeaders() },
    )
  }

  async detachSchool(id: GroupId, organizationSlug: string): Promise<void> {
    await axios.post(
      `${API_BASE_URL}/tenants/groups/${id}/detach/`,
      { organization: organizationSlug },
      { headers: getAuthHeaders() },
    )
  }

  async listMembers(id: GroupId): Promise<GroupMember[]> {
    const res = await axios.get(`${API_BASE_URL}/tenants/groups/${id}/members/`, { headers: getAuthHeaders() })
    return listOf<GroupMember>(res.data)
  }

  async addMember(id: GroupId, payload: AddMemberPayload): Promise<AddMemberResponse> {
    const res = await axios.post(`${API_BASE_URL}/tenants/groups/${id}/members/`, payload, {
      headers: getAuthHeaders(),
    })
    return res.data
  }

  async removeMember(id: GroupId, username: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/tenants/groups/${id}/members/`, {
      headers: getAuthHeaders(),
      data: { username },
    })
  }
}

export const groupsService = new GroupsService()
