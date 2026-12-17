/**
 * Attendance modes API: one mark per day ("daily") or one per period ("period").
 * The school picks the mode at onboarding and can change it in Settings.
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type AttendanceMode = 'daily' | 'period'

export interface AttendanceModeSettings {
  mode: AttendanceMode
  daily_present_threshold_percent: number
  allow_backdated_entry: boolean
  max_backdated_days: number
  notify_parents_on_absent: boolean
  low_attendance_threshold: number
  mode_changed_at: string | null
}

export type AttendanceModeSettingsUpdate = Partial<Omit<AttendanceModeSettings, 'mode_changed_at'>>

export type AttendanceModeSettingsResponse = AttendanceModeSettings & { warning?: string }

export type MarkStatus = 'present' | 'absent' | 'late' | 'excused'

/** An item from my-periods: a period card (period mode) or a class-teacher section (daily mode). */
export interface MyPeriodItem {
  entry_id?: string
  period_id?: string
  period_name?: string
  start_time?: string
  end_time?: string
  section_id: string
  section_name: string
  subject?: string
  is_substitution?: boolean
  /** How many students have a mark for this period (the API sends a count). */
  marked: number | boolean
  /** True when every student in the section has a mark. */
  is_marked?: boolean
  present_count: number
  absent_count: number
  total_students: number
}

export interface MyPeriodsResponse {
  mode: AttendanceMode
  date: string
  items: MyPeriodItem[]
}

export interface RosterStudent {
  student_id: string
  name: string
  roll_number: string
  status: MarkStatus | null
  /** Approved student leave covers this date. */
  on_leave?: boolean
}

export interface PeriodRosterResponse {
  marked?: boolean
  results?: RosterStudent[]
  students?: RosterStudent[]
}

export interface DaySummaryPeriod {
  period_id: string
  period_name: string
  status: string
}

export type DayStatus = 'present' | 'absent' | 'partial' | 'late' | 'no_record'

export interface DaySummaryDay {
  date: string
  status: DayStatus
  present_periods: number
  total_periods: number
  periods: DaySummaryPeriod[]
}

export interface DaySummaryResponse {
  mode: AttendanceMode
  results: DaySummaryDay[]
}

export interface AbsenteeFilters {
  date?: string
  section?: string
  period?: string
  status?: string
  grade?: string
}

export interface AbsenteeRow {
  student_id: string
  name: string
  admission_number: string
  section: string
  period: string | null
  status: string
  remarks: string
  /** Approved student leave covers this date. */
  on_leave?: boolean
}

export interface ChronicAbsenceFilters {
  from?: string
  to?: string
  section?: string
  threshold_percent?: number
  min_days?: number
}

export interface ChronicAbsenceRow {
  student: { id: string; name: string; admission_number: string }
  section: string | { id: string; name: string } | null
  percentage: number
  days_present: number
  days_absent: number
  days_recorded: number
  consecutive_absent_days: number
}

export interface SavePeriodAttendanceInput {
  section_id: string
  date: string
  /** Timetable Period id. Required in period mode; MUST be omitted in daily mode. */
  period?: string
  attendance_records: { student_id: string; status: MarkStatus; remarks?: string }[]
}

function clean<T extends object>(params?: T): Partial<T> | undefined {
  if (!params) {return undefined}
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {out[k] = v}
  }
  return out as Partial<T>
}

export const attendanceModesApi = {
  async getSettings(): Promise<AttendanceModeSettings> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance-settings/current/`, { headers: getAuthHeaders() })
    return r.data
  },

  async updateSettings(data: AttendanceModeSettingsUpdate): Promise<AttendanceModeSettingsResponse> {
    const r = await axios.patch(`${API_BASE_URL}/academics/attendance-settings/current/`, data, {
      headers: getAuthHeaders(),
    })
    return r.data
  },

  async getMyPeriods(date: string): Promise<MyPeriodsResponse> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/my-periods/`, {
      headers: getAuthHeaders(),
      params: { date },
    })
    return r.data
  },

  async getPeriodRoster(params: { section: string; date: string; period: string }): Promise<RosterStudent[]> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/period-roster/`, {
      headers: getAuthHeaders(),
      params,
    })
    const body = r.data as PeriodRosterResponse | RosterStudent[]
    if (Array.isArray(body)) {return body}
    return body.results ?? body.students ?? []
  },

  /** Save through bulk-create. `period` is only included when provided (period mode). */
  async savePeriodAttendance(input: SavePeriodAttendanceInput): Promise<unknown> {
    const body: SavePeriodAttendanceInput = { ...input }
    if (!body.period) {delete body.period}
    const r = await axios.post(`${API_BASE_URL}/academics/attendance/bulk-create/`, body, {
      headers: getAuthHeaders(),
    })
    return r.data
  },

  async getDaySummary(params: { student: string; from: string; to: string }): Promise<DaySummaryResponse> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/day-summary/`, {
      headers: getAuthHeaders(),
      params,
    })
    return r.data
  },

  async getAbsentees(filters: AbsenteeFilters): Promise<AbsenteeRow[]> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/absentees/`, {
      headers: getAuthHeaders(),
      params: clean(filters),
    })
    return r.data.results ?? []
  },

  async downloadAbsenteesCsv(filters: AbsenteeFilters): Promise<Blob> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/absentees/`, {
      headers: getAuthHeaders(),
      params: { ...clean(filters), format: 'csv' },
      responseType: 'blob',
    })
    return r.data as Blob
  },

  async getChronicAbsence(filters: ChronicAbsenceFilters): Promise<ChronicAbsenceRow[]> {
    const r = await axios.get(`${API_BASE_URL}/academics/attendance/chronic-absence/`, {
      headers: getAuthHeaders(),
      params: clean(filters),
    })
    return r.data.results ?? []
  },
}
