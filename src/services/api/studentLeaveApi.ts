/**
 * Student leave requests (/student-leave/...): parents apply for their child's leave,
 * the class teacher or the school office approves. The reason and the medical note are private
 * to the family and the school: never log them.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}
const cfg = (params?: Record<string, unknown>) => ({ headers: authHeaders(), params })

export const LEAVE_REASON_TYPES = ['sick', 'family_event', 'travel', 'religious', 'other'] as const
export type LeaveReasonType = (typeof LEAVE_REASON_TYPES)[number]
export const LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const
export type LeaveStatus = (typeof LEAVE_STATUSES)[number]
export type LeaveSession = 'morning' | 'afternoon'

/** Same limits as the server (student_leave/services.py). */
export const LEAVE_MAX_SPAN_DAYS = 30
export const LEAVE_MAX_PAST_DAYS = 7
export const LEAVE_ATTACHMENT_MAX_MB = 5
export const LEAVE_ATTACHMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp'
export const LEAVE_REASON_MAX = 500
export const LEAVE_NOTE_MAX = 300

export interface StudentLeaveRequest {
  id: string
  student: string
  student_name: string
  admission_number: string
  section_id: string | null
  section_name: string
  from_date: string
  to_date: string
  days: number
  reason_type: LeaveReasonType
  reason: string
  half_day: boolean
  session: LeaveSession | ''
  attachment_url: string | null
  attachment_name: string
  status: LeaveStatus
  requested_by_name: string
  decided_by_name: string
  decided_at: string | null
  decision_note: string
  can_cancel: boolean
  created_at: string
  updated_at: string
  /** Present only on the response to a duplicate apply (the existing request was returned). */
  merged?: boolean
}

export interface LeaveListResponse {
  count: number
  next: string | null
  previous: string | null
  results: StudentLeaveRequest[]
}

export interface LeaveFilters {
  status?: string
  student?: string
  section?: string
  date_from?: string
  date_to?: string
  page?: number
  page_size?: number
}

export interface ApplyLeaveInput {
  student: string
  from_date: string
  to_date: string
  reason_type: LeaveReasonType
  reason: string
  half_day: boolean
  session: LeaveSession | ''
  attachment?: File | null
}

export interface ChildLeaveSummary {
  student_id: string
  student_name: string
  pending_count: number
  upcoming: {
    id: string
    from_date: string
    to_date: string
    status: LeaveStatus
    half_day: boolean
    session: LeaveSession | ''
    reason_type: LeaveReasonType
  }[]
}

/** Why the file is refused ('type' or 'size'), or null when it may be attached. */
export function checkLeaveAttachment(file: File): 'type' | 'size' | null {
  const ext = file.name.includes('.') ? `.${file.name.split('.').pop()!.toLowerCase()}` : ''
  if (!LEAVE_ATTACHMENT_ACCEPT.split(',').includes(ext)) {return 'type'}
  if (file.size > LEAVE_ATTACHMENT_MAX_MB * 1024 * 1024) {return 'size'}
  return null
}

/** Calendar days between two ISO dates, inclusive. */
export function inclusiveDays(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) {return 0}
  return Math.round((b - a) / 86_400_000) + 1
}

/** First message of a DRF 400 body, or null (used to show the server's own wording). */
export function serverLeaveMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) {return null}
  const data = error.response.data as Record<string, unknown> | undefined
  if (!data || typeof data !== 'object') {return null}
  const walk = (v: unknown): string | null => {
    if (typeof v === 'string') {return v}
    if (Array.isArray(v)) {return v.length ? walk(v[0]) : null}
    if (v && typeof v === 'object') {
      for (const x of Object.values(v)) {
        const m = walk(x)
        if (m) {return m}
      }
    }
    return null
  }
  return walk(data.errors ?? data.error ?? data) ?? null
}

const clean = (o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''))

export const studentLeaveApi = {
  async list(filters: LeaveFilters = {}): Promise<LeaveListResponse> {
    const data = (await axios.get(`${API_BASE_URL}/student-leave/requests/`, cfg(clean({ ...filters })))).data
    return Array.isArray(data) ? { count: data.length, next: null, previous: null, results: data } : data
  },
  async get(id: string): Promise<StudentLeaveRequest> {
    return (await axios.get(`${API_BASE_URL}/student-leave/requests/${id}/`, cfg())).data
  },
  async apply(input: ApplyLeaveInput): Promise<StudentLeaveRequest> {
    const { attachment, ...rest } = input
    if (attachment) {
      const form = new FormData()
      Object.entries(rest).forEach(([k, v]) => form.append(k, String(v)))
      form.append('attachment', attachment)
      return (await axios.post(`${API_BASE_URL}/student-leave/requests/`, form, cfg())).data
    }
    return (await axios.post(`${API_BASE_URL}/student-leave/requests/`, rest, cfg())).data
  },
  async cancel(id: string): Promise<StudentLeaveRequest> {
    return (await axios.patch(`${API_BASE_URL}/student-leave/requests/${id}/`, { status: 'cancelled' }, cfg())).data
  },
  async approve(id: string, note = ''): Promise<StudentLeaveRequest> {
    return (await axios.post(`${API_BASE_URL}/student-leave/requests/${id}/approve/`, { note }, cfg())).data
  },
  async reject(id: string, note = ''): Promise<StudentLeaveRequest> {
    return (await axios.post(`${API_BASE_URL}/student-leave/requests/${id}/reject/`, { note }, cfg())).data
  },
  async pendingCount(): Promise<number> {
    return (await axios.get(`${API_BASE_URL}/student-leave/requests/pending-count/`, cfg())).data.count
  },
  async childrenSummary(): Promise<ChildLeaveSummary[]> {
    return (await axios.get(`${API_BASE_URL}/student-leave/parent/children-summary/`, cfg())).data.results
  },
}
