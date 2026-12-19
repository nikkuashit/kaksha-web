/** Mass edit of a field for selected students: preview, apply, undo (kaksha-api, /academics/bulk-edit/). */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/academics/bulk-edit`

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type BulkEditKind = 'section' | 'house' | 'bus_stop'

export type BulkEditChange =
  | { kind: 'section'; section_id: string }
  | { kind: 'house'; house_id: string | null }
  | { kind: 'bus_stop'; pickup_route?: string | null; pickup_stop?: string | null; drop_route?: string | null; drop_stop?: string | null }

export interface BulkEditRow {
  student_id: string
  name: string
  admission_number: string
  from: string
  to: string
  problem: string | null
  skip: boolean
  warning: string | null
}

export interface BulkEditSummary {
  total: number
  will_change: number
  unchanged: number
  problems: number
  warnings: number
}

export interface BulkEditJob {
  id: string
  kind: BulkEditKind
  status: 'previewed' | 'applied' | 'undone'
  created_at: string
  applied_at: string | null
  undone_at: string | null
  expires_at: string
  applied_count: number
  skipped_count: number
  restored_count: number
  conflict_count: number
  total: number
  summary: BulkEditSummary
  can_undo: boolean
  can_apply: boolean
  created_by: string
  rows?: BulkEditRow[]
}

export interface BulkEditUndoResult extends BulkEditJob {
  conflicts: { student_id: string; name: string }[]
}

export const bulkEditService = {
  async preview(studentIds: string[], change: BulkEditChange): Promise<BulkEditJob> {
    const { data } = await axios.post<BulkEditJob>(`${BASE}/preview/`, { student_ids: studentIds, change }, { headers: headers() })
    return data
  },
  async apply(id: string): Promise<BulkEditJob> {
    const { data } = await axios.post<BulkEditJob>(`${BASE}/${id}/apply/`, {}, { headers: headers() })
    return data
  },
  async undo(id: string): Promise<BulkEditUndoResult> {
    const { data } = await axios.post<BulkEditUndoResult>(`${BASE}/${id}/undo/`, {}, { headers: headers() })
    return data
  },
  async recent(): Promise<BulkEditJob[]> {
    const { data } = await axios.get<{ results: BulkEditJob[] }>(`${BASE}/`, { headers: headers() })
    return data.results
  },
}

export const MAX_BULK_STUDENTS = 500
