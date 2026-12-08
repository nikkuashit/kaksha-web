/**
 * Behaviour and counselling log API (/conduct/...). Counselling data about
 * children: never log values, never cache to localStorage.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}
const cfg = (params?: Record<string, unknown>) => ({ headers: authHeaders(), params })

export const ENTRY_TYPES = ['discipline', 'counsellor', 'parent_contact', 'achievement', 'other'] as const
export type EntryType = (typeof ENTRY_TYPES)[number]
export const SEVERITIES = ['low', 'medium', 'high'] as const
export type Severity = (typeof SEVERITIES)[number]

/** Types a teacher (school_staff) may record; the rest are counsellor/admin only. */
export const STAFF_ENTRY_TYPES: EntryType[] = ['discipline', 'parent_contact', 'achievement', 'other']

export interface BehaviourEntry {
  id: string
  student: string
  student_name: string
  entry_type: EntryType
  entry_type_display: string
  severity: Severity | ''
  occurred_on: string
  title: string
  description: string
  follow_up: string
  follow_up_date: string | null
  follow_up_done: boolean
  visible_to_parents: boolean
  /** Absent for everyone except admin and counsellor. */
  private_notes?: string
  author_name: string
  can_edit: boolean
  created_at: string
  updated_at: string
}

export type BehaviourInput = Partial<
  Pick<BehaviourEntry,
    'student' | 'entry_type' | 'severity' | 'occurred_on' | 'title' | 'description' | 'follow_up' |
    'follow_up_date' | 'follow_up_done' | 'visible_to_parents' | 'private_notes'>
>

export interface BehaviourFilters {
  student?: string
  entry_type?: string
  severity?: string
  date_from?: string
  date_to?: string
  follow_up?: 'pending'
  search?: string
}

export interface BehaviourSummary {
  total: number
  last_30_days: number
  follow_ups_pending: number
  follow_ups_overdue: number
}

export interface ParentBehaviourEntry {
  id: string
  entry_type: EntryType
  entry_type_display: string
  severity: Severity | ''
  occurred_on: string
  title: string
  description: string
  follow_up: string
  follow_up_date: string | null
  follow_up_done: boolean
}

const asList = <T,>(data: unknown): T[] =>
  Array.isArray(data) ? (data as T[]) : ((data as { results?: T[] })?.results ?? [])

/** Flatten a DRF error into one readable line. */
export function conductErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 403 || status === 404) {return 'You do not have access to this entry.'}
    const data = error.response?.data as Record<string, unknown> | undefined
    if (status === 400 && data && typeof data === 'object') {
      const first = Object.entries(data)[0]
      if (first) {
        const [key, val] = first
        const text = Array.isArray(val) ? String(val[0]) : typeof val === 'string' ? val : 'is not valid'
        return `${key.replace(/_/g, ' ')}: ${text}`
      }
    }
  }
  return 'Could not save. Check your connection and try again.'
}

export const conductApi = {
  async list(filters: BehaviourFilters = {}): Promise<BehaviourEntry[]> {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''))
    return asList((await axios.get(`${API_BASE_URL}/conduct/entries/`, cfg(params))).data)
  },
  async create(body: BehaviourInput): Promise<BehaviourEntry> {
    return (await axios.post(`${API_BASE_URL}/conduct/entries/`, body, cfg())).data
  },
  async update(id: string, body: BehaviourInput): Promise<BehaviourEntry> {
    return (await axios.patch(`${API_BASE_URL}/conduct/entries/${id}/`, body, cfg())).data
  },
  async remove(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/conduct/entries/${id}/`, cfg())
  },
  async summary(): Promise<BehaviourSummary> {
    return (await axios.get(`${API_BASE_URL}/conduct/summary/`, cfg())).data
  },
  async myChild(studentId: string): Promise<ParentBehaviourEntry[]> {
    return asList((await axios.get(`${API_BASE_URL}/conduct/my-children/${studentId}/`, cfg())).data)
  },
}
