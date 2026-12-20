/** Teacher-by-period matrix (/timetable/matrix/) and "where is this student now" (/academics/students/<id>/locate/). */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface MatrixCell {
  entry_id: string
  section: string
  section_id: string
  subject: string
  room: string
  clash?: boolean
  free?: boolean
  covered_by?: string
  covering_for?: string
}

export interface MatrixTeacher {
  id: string
  name: string
  employee_code: string
  load: number
  free_periods: number
  cells: Record<string, MatrixCell>
}

export interface Matrix {
  template: { id: string; name: string } | null
  day: number
  day_name: string
  date: string
  week: boolean
  periods: { id: string; name: string; start: string; end: string; type: 'regular' | 'break' | 'lunch' | 'assembly' }[]
  teachers: MatrixTeacher[]
  clashes: { teacher_id: string; teacher: string; day: number; period_id: string; sections: string[] }[]
  unassigned: { section: string; subject: string; period_id: string; day: number }[]
  free_by_period: Record<string, string[]>
}

export type LocateKind =
  | 'regular' | 'break' | 'lunch' | 'assembly' | 'before_school' | 'after_school' | 'between_periods'
  | 'holiday_or_weekend' | 'no_timetable'

export interface Located {
  student: { id: string; name: string; admission_number: string; section: string }
  now: { local_time: string; date: string; weekday: number; timezone: string; kind: LocateKind; period: { name: string; start: string; end: string } | null }
  expected: { section: string; subject: string; teacher: string; room: string; note: string }
  attendance: { today_status: string; period_status: string | null; on_leave: boolean }
  bus: { on_bus: boolean; last_status: string | null; route: string; trip_type: string } | null
  alerts: { severity: string; title: string; summary: string }[]
  summary: string
}

export const timetableToolsApi = {
  async matrix(params: { day?: number; date?: string; week?: boolean; template?: string } = {}): Promise<Matrix> {
    const query: Record<string, string | number> = {}
    if (params.day !== undefined) {query.day = params.day}
    if (params.date) {query.date = params.date}
    if (params.week) {query.week = 1}
    if (params.template) {query.template = params.template}
    const { data } = await axios.get<Matrix>(`${API_BASE_URL}/timetable/matrix/`, { headers: headers(), params: query })
    return data
  },
  async locate(studentId: string): Promise<Located> {
    const { data } = await axios.get<Located>(`${API_BASE_URL}/academics/students/${studentId}/locate/`, { headers: headers() })
    return data
  },
}
