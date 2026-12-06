/**
 * Student portal: the signed-in student's own home, grades, assignments and achievements.
 * Endpoints under /academics/student-portal/ (students only, published data only).
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/academics/student-portal`

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface PortalMarkRow {
  exam_id: string
  exam_name: string
  exam_type: string
  subject: string
  subject_code: string
  exam_date: string | null
  marks_obtained: number | null
  max_marks: number
  percentage: number | null
  grade: string
  is_absent: boolean
  passing_marks: number | null
  passed: boolean | null
  remarks: string
}

export interface PortalHome {
  today: string
  weekday: string
  student: { id: string; name: string; grade_name: string; section_name: string; section_letter: string; roll_number: string }
  timetable_today: {
    period: string
    period_type: string
    start_time: string
    end_time: string
    subject: string
    teacher: string
    room: string
  }[]
  attendance: {
    month: string
    this_month: {
      present: number
      absent: number
      late: number
      excused: number
      total_days: number
      percentage: number | null
    }
    last_5_days: { date: string; status: string }[]
  }
  homework: {
    pending_count: number
    overdue_count: number
    next_due: { id: string; title: string; subject: string; due_date: string; days_until_due: number }[]
  }
  latest_results: PortalMarkRow[]
  announcements: {
    id: string
    kind: 'announcement' | 'circular'
    title: string
    summary: string
    category: string
    priority: string
    date: string
  }[]
  next_exam: { id: string; name: string; subject: string; exam_type: string; exam_date: string; days_until: number } | null
}

export interface PortalGrades {
  count: number
  page: number
  page_size: number
  exams: {
    exam_type: { id: string; name: string; code: string }
    academic_year: string
    exam_date: string | null
    subjects: PortalMarkRow[]
    result: {
      total_marks_obtained: number | null
      total_max_marks: number | null
      percentage: number | null
      grade: string
      rank: number | null
      published_at: string | null
    } | null
  }[]
  subject_averages: { subject: string; average: number; exams_count: number }[]
  overall_average: number | null
  note: string
}

export type AssignmentStatus = 'pending' | 'submitted' | 'late' | 'graded'

export interface PortalAssignment {
  id: string
  title: string
  description: string
  subject: string
  teacher: string
  priority: string
  assigned_date: string
  due_date: string
  days_until_due: number
  is_overdue: boolean
  status: AssignmentStatus
  attachment_url: string | null
  submission: {
    id: string
    status: string
    submitted_at: string | null
    is_late: boolean
    text: string
    file_name: string | null
    file_url: string | null
  } | null
  grade: {
    marks_obtained: number | null
    max_marks: number | null
    percentage: number | null
    feedback: string
    graded_at: string | null
  } | null
  can_submit: boolean
}

export interface PortalAssignments {
  count: number
  page: number
  page_size: number
  summary: { pending: number; submitted: number; late: number; graded: number; overdue: number; total: number }
  results: PortalAssignment[]
  submissions_enabled: boolean
  submission_rules: {
    max_file_mb: number
    allowed_extensions: string[]
    max_text_length: number
    late_submissions_allowed: boolean
    note: string
  }
}

export interface PortalAchievement {
  key: string
  type: 'perfect_attendance' | 'attendance_95' | 'score_90' | 'top_3_rank' | 'homework_streak'
  title: string
  description: string
  earned_on: string
  evidence: string
}

export interface PortalAchievements {
  count: number
  achievements: PortalAchievement[]
  hint: string
  how_it_works: { key: string; rule: string }[]
}

export interface SubmitPayload {
  text?: string
  file?: File | null
}

export const studentPortalApi = {
  async getHome(): Promise<PortalHome> {
    return (await axios.get(`${BASE}/home/`, { headers: getAuthHeaders() })).data
  },
  async getGrades(params?: { page?: number; page_size?: number }): Promise<PortalGrades> {
    return (await axios.get(`${BASE}/grades/`, { headers: getAuthHeaders(), params })).data
  },
  async getAssignments(params?: { status?: AssignmentStatus; page?: number; page_size?: number }): Promise<PortalAssignments> {
    return (await axios.get(`${BASE}/assignments/`, { headers: getAuthHeaders(), params })).data
  },
  async submitAssignment(id: string, payload: SubmitPayload): Promise<PortalAssignment> {
    const form = new FormData()
    if (payload.text) {
      form.append('submission_text', payload.text)
    }
    if (payload.file) {
      form.append('file', payload.file)
    }
    return (await axios.post(`${BASE}/assignments/${id}/submit/`, form, { headers: getAuthHeaders() })).data
  },
  async getAchievements(): Promise<PortalAchievements> {
    return (await axios.get(`${BASE}/achievements/`, { headers: getAuthHeaders() })).data
  },
}

/** A short human message for an API failure (never a raw stack or HTML). */
export function portalErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const data = (error as { response?: { data?: Record<string, unknown> } })?.response?.data
  if (data && typeof data === 'object') {
    const first = data.detail ?? data.file ?? data.submission_text
    if (typeof first === 'string') {
      return first
    }
    if (Array.isArray(first) && typeof first[0] === 'string') {
      return first[0]
    }
  }
  return fallback
}
