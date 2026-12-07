/**
 * Student alerts API. One combined, role-filtered list at /academics/students/<id>/alerts/
 * plus CRUD for custom alerts at /academics/students/<id>/custom-alerts/ (admin writes).
 * Also the soft-delete helpers (deleted students list and restore).
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const base = (studentId: string) => `${API_BASE_URL}/academics/students/${studentId}`
const cfg = () => ({ headers: authHeaders() })

export type AlertSeverity = 'info' | 'warning' | 'critical'
export type AlertType = 'custom' | 'guardian_restriction' | 'fee_due' | 'behaviour' | 'medical'

export interface StudentAlertItem {
  id: string | null
  type: AlertType
  severity: AlertSeverity
  title: string
  summary: string
  source: string
}

export interface StudentAlertList {
  student: string
  count: number
  results: StudentAlertItem[]
}

export interface CustomAlert {
  id: string
  student: string
  type: 'custom'
  severity: AlertSeverity
  title: string
  detail: string
  active: boolean
  starts_on: string | null
  ends_on: string | null
  created_by: number | null
  created_at: string
}

export type CustomAlertInput = Partial<
  Pick<CustomAlert, 'severity' | 'title' | 'detail' | 'active' | 'starts_on' | 'ends_on'>
>

export interface DeletedStudent {
  id: string
  admission_number: string
  first_name: string
  last_name: string
  full_name: string
  section_name?: string
  status: string
  deleted_at: string | null
}

interface Page<T> {
  count?: number
  results: T[]
}

/** Severity colours shared by the alert strip and the details dialog. */
export const SEVERITY_STYLES: Record<AlertSeverity, { chip: string; label: string }> = {
  info: { chip: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Info' },
  warning: { chip: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Warning' },
  critical: { chip: 'bg-red-50 text-red-700 border-red-200', label: 'Critical' },
}

export const studentAlertsService = {
  async list(studentId: string): Promise<StudentAlertList> {
    const { data } = await axios.get<StudentAlertList>(`${base(studentId)}/alerts/`, cfg())
    return data
  },

  async listCustom(studentId: string): Promise<CustomAlert[]> {
    const { data } = await axios.get<CustomAlert[]>(`${base(studentId)}/custom-alerts/`, cfg())
    return data
  },

  async createCustom(studentId: string, body: CustomAlertInput): Promise<CustomAlert> {
    const { data } = await axios.post<CustomAlert>(`${base(studentId)}/custom-alerts/`, body, cfg())
    return data
  },

  async updateCustom(studentId: string, alertId: string, body: CustomAlertInput): Promise<CustomAlert> {
    const { data } = await axios.patch<CustomAlert>(`${base(studentId)}/custom-alerts/${alertId}/`, body, cfg())
    return data
  },

  async deleteCustom(studentId: string, alertId: string): Promise<void> {
    await axios.delete(`${base(studentId)}/custom-alerts/${alertId}/`, cfg())
  },

  async listDeletedStudents(): Promise<DeletedStudent[]> {
    const { data } = await axios.get<Page<DeletedStudent> | DeletedStudent[]>(
      `${API_BASE_URL}/academics/students/`,
      { ...cfg(), params: { only_deleted: 1, page_size: 200 } }
    )
    return Array.isArray(data) ? data : data.results
  },

  async restoreStudent(studentId: string): Promise<DeletedStudent> {
    const { data } = await axios.post<DeletedStudent>(`${base(studentId)}/restore/`, {}, cfg())
    return data
  },
}
