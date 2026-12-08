/** Nurse module API (/health/nurse/..., screenings, lookups). Children's health data: never log values. */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}
const cfg = (params?: Record<string, unknown>) => ({ headers: authHeaders(), params })

export const SCREENING_TYPES = ['vision', 'hearing', 'dental', 'growth', 'general', 'other'] as const
export type ScreeningType = (typeof SCREENING_TYPES)[number]
export const SCREENING_RESULTS = ['normal', 'needs_followup', 'referred'] as const
export type ScreeningResult = (typeof SCREENING_RESULTS)[number]

export interface Screening {
  id: string
  screening_type: ScreeningType
  screened_on: string
  result: ScreeningResult
  result_note: string
  height_cm: string | null
  weight_kg: string | null
  bmi: number | null
  created_at: string
}
export type ScreeningInput = Partial<Pick<Screening, 'screening_type' | 'screened_on' | 'result' | 'result_note'>> & {
  height_cm?: string | null
  weight_kg?: string | null
}

export interface OverdueImmunisation {
  id: string
  student_id: string
  student_name: string
  class: string
  vaccine_name: string
  dose_number: number
  due_date: string
  days_overdue: number
}
export interface NurseVisitRow {
  id: string
  student_id: string
  student_name: string
  class: string
  visited_at: string
  complaint: string
  action_taken: string
  parent_informed: boolean
}
export interface NurseDashboard {
  overdue_immunisations: OverdueImmunisation[]
  overdue_count: number
  upcoming_immunisations_30d: number
  visits_today: number
  visits_parent_not_informed: NurseVisitRow[]
  recent_visits: NurseVisitRow[]
}
export interface StudentLookupRow { id: string; name: string; admission_number: string; class: string }

const asList = <T,>(data: unknown): T[] =>
  Array.isArray(data) ? (data as T[]) : ((data as { results?: T[] })?.results ?? [])

export const nurseApi = {
  async dashboard(): Promise<NurseDashboard> {
    return (await axios.get(`${API_BASE_URL}/health/nurse/dashboard/`, cfg())).data
  },
  async lookup(search: string): Promise<StudentLookupRow[]> {
    return asList((await axios.get(`${API_BASE_URL}/health/students/`, cfg({ search }))).data)
  },
  async listScreenings(studentId: string): Promise<Screening[]> {
    return asList((await axios.get(`${API_BASE_URL}/health/students/${studentId}/screenings/`, cfg())).data)
  },
  async addScreening(studentId: string, body: ScreeningInput): Promise<Screening> {
    return (await axios.post(`${API_BASE_URL}/health/students/${studentId}/screenings/`, body, cfg())).data
  },
  async deleteScreening(studentId: string, id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/health/students/${studentId}/screenings/`, cfg({ id }))
  },
  async updateVaccination(studentId: string, id: string, body: Record<string, unknown>): Promise<unknown> {
    return (await axios.patch(`${API_BASE_URL}/health/students/${studentId}/vaccinations/${id}/`, body, cfg())).data
  },
  async markParentInformed(studentId: string, visitId: string): Promise<unknown> {
    return (await axios.patch(`${API_BASE_URL}/health/students/${studentId}/sickbay/${visitId}/`, { parent_informed: true }, cfg())).data
  },
}
