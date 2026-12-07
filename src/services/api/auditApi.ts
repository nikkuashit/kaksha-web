/** Audit log API: GET /tenants/audit-log/ (school admin), /accounts/users/<id>/login-history/. */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface AuditEntry {
  id: string
  created_at: string
  user: string | null
  user_name: string
  user_username: string
  user_role: string
  action: string
  object_type: string
  object_id: string
  object_repr: string
  changes: { before?: Record<string, unknown>; after?: Record<string, unknown>; extra?: Record<string, unknown> }
  ip_address: string | null
  user_agent: string
  request_id: string
}

export interface AuditFilters {
  action?: string
  object_type?: string
  object_id?: string
  user?: string
  date_from?: string
  date_to?: string
  search?: string
  page?: number
  page_size?: number
}

export interface AuditPage {
  count: number
  next: string | null
  previous: string | null
  results: AuditEntry[]
}

function clean(filters: AuditFilters) {
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''))
}

export const auditService = {
  async list(filters: AuditFilters = {}): Promise<AuditPage> {
    const res = await axios.get<AuditPage>(`${API_BASE_URL}/tenants/audit-log/`, { params: clean(filters) })
    return res.data
  },

  async get(id: string): Promise<AuditEntry> {
    const res = await axios.get<AuditEntry>(`${API_BASE_URL}/tenants/audit-log/${id}/`)
    return res.data
  },

  /** CSV of the filtered log (the API refuses more than 10,000 rows with a 400). */
  async exportCsv(filters: AuditFilters = {}): Promise<Blob> {
    const { page: _page, page_size: _size, ...rest } = filters
    const res = await axios.get(`${API_BASE_URL}/tenants/audit-log/`, {
      params: { ...clean(rest), format: 'csv' },
      responseType: 'blob',
    })
    return res.data as Blob
  },

  async loginHistory(userId: number | string): Promise<AuditEntry[]> {
    const res = await axios.get<AuditEntry[]>(`${API_BASE_URL}/accounts/users/${userId}/login-history/`)
    return res.data
  },
}

/** Human message for a failed export (400 "too many rows" comes back as a blob). */
export async function exportErrorMessage(error: unknown): Promise<string> {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (data instanceof Blob) {
    try {
      const body = JSON.parse(await data.text()) as { detail?: string }
      if (body.detail) {
        return body.detail
      }
    } catch {
      /* fall through */
    }
  }
  return 'Could not export the audit log. Please try again.'
}
