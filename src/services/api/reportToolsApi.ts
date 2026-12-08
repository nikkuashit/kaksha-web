/**
 * Report tools API (/report-tools/): absence report, custom lists, report queue, system banners.
 * Server-side permissions decide everything; this file only shapes requests and responses.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/report-tools`

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ------------------------------------------------------------------ absence report

export interface AbsenceFilters {
  date_from?: string
  date_to?: string
  section?: string
  threshold_percent?: number | string
  threshold_days?: number | string
  min_days?: number | string
  chronic_only?: boolean
}

export interface AbsenceRow {
  student_id: string
  admission_number: string
  name: string
  section: string
  marked_days: number
  present_days: number
  absent_days: number
  partial_days: number
  excused_days: number
  attendance_percent: number | null
  absent_percent: number | null
  longest_streak: number
  longest_streak_from: string
  longest_streak_to: string
  current_streak: number
  is_chronic: boolean
}

export interface AbsenceReport {
  mode: 'daily' | 'period'
  date_from: string
  date_to: string
  threshold: { percent: number; days: number; min_days: number }
  summary: {
    students: number
    students_with_marks: number
    chronic_count: number
    average_attendance_percent: number | null
    total_absent_days: number
  }
  chronic_students: AbsenceRow[]
  results: AbsenceRow[]
}

export interface AbsenceSettings {
  chronic_percent: string | number
  chronic_days: number
  min_marked_days: number
  lookback_days: number
}

export interface ChronicSummary {
  count: number
  window_days: number
  top: { student_id: string; name: string; section: string; absent_days: number; absent_percent: number | null; current_streak: number }[]
}

export interface StudentChronicFlag {
  chronic: boolean
  window_days: number
  marked_days: number
  absent_days: number
  current_streak: number
  longest_streak: number
}

// ------------------------------------------------------------------ jobs / exports

export type ExportFormat = 'pdf' | 'excel' | 'csv'
export type JobStatus = 'queued' | 'running' | 'done' | 'failed'

export interface Watermark {
  enabled: boolean
  text?: string
}

export interface ReportJob {
  id: string
  kind: 'custom_list' | 'absentee'
  title: string
  file_format: ExportFormat
  status: JobStatus
  attempts: number
  error: string
  row_count: number | null
  created_at: string
  started_at: string | null
  finished_at: string | null
  expires_at: string | null
  expired: boolean
  download_url: string | null
  watermark_text: string
}

/** A job that is still going to change (the queue page and header indicator poll while any exist). */
export const isJobActive = (j: Pick<ReportJob, 'status'>) => j.status === 'queued' || j.status === 'running'

// ------------------------------------------------------------------ custom lists

export interface CatalogColumn { key: string; label: string; kind: string }
export interface CatalogFilter { key: string; label: string; kind: 'choice' | 'date' | 'uuid' | 'text' | 'bool' | 'number'; choices: string[] | null }
export interface CatalogEntity { key: string; label: string; columns: CatalogColumn[]; filters: CatalogFilter[] }

export interface ListDefinition {
  entity: string
  columns: string[]
  filters: Record<string, string | number | boolean>
}

export interface SavedList extends ListDefinition {
  id: string
  name: string
  is_shared: boolean
  owner_name: string
  is_owner: boolean
}

export interface ListPreview { columns: string[]; rows: (string | number | null)[][]; total: number; truncated: boolean }

// ------------------------------------------------------------------ banners

export type BannerLevel = 'info' | 'warning' | 'critical'

export interface ActiveBanner {
  id: string
  message: string
  level: BannerLevel
  ends_at: string | null
  dismissible: boolean
}

export interface ManagedBanner {
  id: string
  message: string
  level: BannerLevel
  starts_at: string | null
  ends_at: string | null
  audience_roles: string[]
  is_active: boolean
  scope: 'platform' | 'school'
}

export type BannerInput = Partial<Omit<ManagedBanner, 'id'>> & { message: string }

const clean = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null))

/** DRF error body -> one readable sentence. */
export function reportToolsError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    const first = d.detail ?? Object.values(d)[0]
    const msg = Array.isArray(first) ? first[0] : first
    if (typeof msg === 'string') {return msg}
  }
  return fallback
}

export const reportToolsApi = {
  async getAbsence(filters: AbsenceFilters): Promise<AbsenceReport> {
    const r = await axios.get(`${BASE}/absentee/`, { headers: authHeaders(), params: clean(filters) })
    return r.data
  },
  async getAbsenceSettings(): Promise<AbsenceSettings> {
    return (await axios.get(`${BASE}/absentee/settings/`, { headers: authHeaders() })).data
  },
  async saveAbsenceSettings(body: Partial<AbsenceSettings>): Promise<AbsenceSettings> {
    return (await axios.put(`${BASE}/absentee/settings/`, body, { headers: authHeaders() })).data
  },
  async exportAbsence(format: ExportFormat, filters: AbsenceFilters, watermark: Watermark): Promise<ReportJob> {
    const body = { format, filters: clean(filters), watermark }
    return (await axios.post(`${BASE}/absentee/export/`, body, { headers: authHeaders() })).data
  },
  async getChronicSummary(): Promise<ChronicSummary> {
    return (await axios.get(`${BASE}/chronic-summary/`, { headers: authHeaders() })).data
  },
  async getStudentFlag(studentId: string): Promise<StudentChronicFlag> {
    return (await axios.get(`${BASE}/absentee/student/${studentId}/`, { headers: authHeaders() })).data
  },

  async getCatalog(): Promise<CatalogEntity[]> {
    const r = await axios.get(`${BASE}/custom-lists/catalog/`, { headers: authHeaders() })
    return r.data.entities ?? []
  },
  async previewList(def: ListDefinition): Promise<ListPreview> {
    return (await axios.post(`${BASE}/custom-lists/preview/`, def, { headers: authHeaders() })).data
  },
  async listSaved(): Promise<SavedList[]> {
    const r = await axios.get(`${BASE}/custom-lists/`, { headers: authHeaders() })
    return Array.isArray(r.data) ? r.data : (r.data.results ?? [])
  },
  async saveList(body: ListDefinition & { name: string; is_shared: boolean }, id?: string): Promise<SavedList> {
    const r = id
      ? await axios.put(`${BASE}/custom-lists/${id}/`, body, { headers: authHeaders() })
      : await axios.post(`${BASE}/custom-lists/`, body, { headers: authHeaders() })
    return r.data
  },
  async deleteList(id: string): Promise<void> {
    await axios.delete(`${BASE}/custom-lists/${id}/`, { headers: authHeaders() })
  },
  async exportList(
    target: { list_id: string } | ListDefinition, format: ExportFormat, watermark: Watermark, title?: string,
  ): Promise<ReportJob> {
    const body = { ...target, format, watermark, title }
    return (await axios.post(`${BASE}/custom-lists/export/`, body, { headers: authHeaders() })).data
  },

  async listJobs(): Promise<ReportJob[]> {
    const r = await axios.get(`${BASE}/jobs/`, { headers: authHeaders() })
    return Array.isArray(r.data) ? r.data : (r.data.results ?? [])
  },
  async retryJob(id: string): Promise<ReportJob> {
    return (await axios.post(`${BASE}/jobs/${id}/retry/`, {}, { headers: authHeaders() })).data
  },
  async deleteJob(id: string): Promise<void> {
    await axios.delete(`${BASE}/jobs/${id}/`, { headers: authHeaders() })
  },

  async getActiveBanners(): Promise<ActiveBanner[]> {
    const r = await axios.get(`${BASE}/banners-active/`, { headers: authHeaders() })
    return r.data.results ?? []
  },
  async listBanners(): Promise<ManagedBanner[]> {
    const r = await axios.get(`${BASE}/banners/`, { headers: authHeaders() })
    return Array.isArray(r.data) ? r.data : (r.data.results ?? [])
  },
  async saveBanner(body: BannerInput & { scope?: 'platform' | 'school' }, id?: string): Promise<ManagedBanner> {
    const r = id
      ? await axios.patch(`${BASE}/banners/${id}/`, body, { headers: authHeaders() })
      : await axios.post(`${BASE}/banners/`, body, { headers: authHeaders() })
    return r.data
  },
  async deleteBanner(id: string): Promise<void> {
    await axios.delete(`${BASE}/banners/${id}/`, { headers: authHeaders() })
  },
}
