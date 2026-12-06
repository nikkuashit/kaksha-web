/**
 * Staff homework API: /academics/homework/ (teachers and admins).
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/academics/homework/`

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type HomeworkStatus = 'open' | 'closed'
export type RosterStatus = 'not_submitted' | 'submitted' | 'late'

export interface Homework {
  id: string
  title: string
  description: string
  subject: { id: string; name: string; code: string }
  section: { id: string; name: string }
  teacher_name: string
  assigned_date: string
  due_date: string
  priority: 'low' | 'medium' | 'high'
  attachment_url: string | null
  attachment_name: string
  is_active: boolean
  status: HomeworkStatus
  submitted_count: number
  total_students: number
  graded_count: number
  can_edit: boolean
  created_at: string
}

export interface HomeworkFilters {
  section?: string
  subject?: string
  status?: HomeworkStatus
  date_from?: string
  date_to?: string
  search?: string
  page?: number
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface HomeworkOptions {
  sections: { id: string; name: string; subject_ids: string[] }[]
  subjects: { id: string; name: string }[]
}

export interface RosterRow {
  student_id: string
  name: string
  roll_number: string
  admission_number: string
  status: RosterStatus
  submission_id: string | null
  submitted_at: string | null
  file_url: string | null
  submission_text: string
  marks_obtained: string | null
  max_marks: string | null
  teacher_feedback: string
  graded_at: string | null
}

export interface Roster {
  homework: Homework
  summary: {
    total: number
    submitted: number
    late: number
    not_submitted: number
    graded: number
    submitted_total: number
  }
  students: RosterRow[]
}

export interface HomeworkInput {
  title: string
  description: string
  section: string
  subject: string
  due_date: string
  assigned_date?: string
  attachment?: File | null
}

export interface GradeInput {
  marks_obtained: number | string
  max_marks?: number | string
  teacher_feedback?: string
}

function toFormData(data: Partial<HomeworkInput>): FormData {
  const fd = new FormData()
  Object.entries(data).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') {return}
    fd.append(k, v as string | Blob)
  })
  return fd
}

export async function listHomework(filters: HomeworkFilters = {}): Promise<Paginated<Homework>> {
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''))
  const r = await axios.get(BASE, { headers: getAuthHeaders(), params })
  return r.data
}

export async function getHomeworkOptions(): Promise<HomeworkOptions> {
  const r = await axios.get(`${BASE}options/`, { headers: getAuthHeaders() })
  return r.data
}

export async function createHomework(data: HomeworkInput): Promise<Homework> {
  const r = await axios.post(BASE, toFormData(data), { headers: getAuthHeaders() })
  return r.data
}

export async function updateHomework(id: string, data: Partial<HomeworkInput> & { remove_attachment?: boolean }): Promise<Homework> {
  const fd = toFormData(data)
  if (data.remove_attachment) {fd.append('remove_attachment', 'true')}
  const r = await axios.patch(`${BASE}${id}/`, fd, { headers: getAuthHeaders() })
  return r.data
}

/** 204 when deleted, 200 with archived=true when students had already submitted. */
export async function deleteHomework(id: string): Promise<{ archived: boolean }> {
  const r = await axios.delete(`${BASE}${id}/`, { headers: getAuthHeaders() })
  return { archived: Boolean(r.data?.archived) }
}

export async function getRoster(id: string): Promise<Roster> {
  const r = await axios.get(`${BASE}${id}/submissions/`, { headers: getAuthHeaders() })
  return r.data
}

export async function gradeSubmission(homeworkId: string, submissionId: string, data: GradeInput) {
  const r = await axios.post(`${BASE}${homeworkId}/submissions/${submissionId}/grade/`, data, {
    headers: getAuthHeaders(),
  })
  return r.data
}

/** A short readable message from a DRF error body. */
export function homeworkErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    if (typeof d.detail === 'string') {return d.detail}
    const first = Object.values(d)[0]
    if (Array.isArray(first) && typeof first[0] === 'string') {return first[0]}
    if (typeof first === 'string') {return first}
  }
  return fallback
}
