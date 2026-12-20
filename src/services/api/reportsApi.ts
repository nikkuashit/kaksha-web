/**
 * Reports & Analytics API Service
 * Provides methods for interacting with reports and analytics endpoints
 */

import { schoolTodayIso } from '@/lib/locale'
import axios from 'axios'
import type {
  StudentListReport,
  StudentProfileReport,
  EnrollmentSummaryReport,
  DailyAttendanceReport,
  MonthlyAttendanceSummary,
  StudentAttendanceReport,
  LowAttendanceAlertsReport,
  FeeCollectionSummaryReport,
  PendingFeesReport,
  PaymentHistoryReport,
  DefaultersListReport,
  ExamResultsReport,
  StudentProgressReport,
  SubjectAnalysisReport,
  GradeDistributionReport,
  AdminDashboard,
  TeacherDashboard,
  QuickStats,
  StudentReportFilters,
  AttendanceReportFilters,
  FeeReportFilters,
  AcademicReportFilters,
  ExportRequest,
  ExportResponse,
  StudentReportItem,
  EnrollmentTrendPoint,
  DailyAttendancePoint,
  RecentActivity,
  UpcomingEvent,
  GradeEnrollment,
  ClassAttendanceBreakdown,
  MonthlyAttendanceBreakdown,
  LowAttendanceAlert,
  PaymentMethodBreakdown,
  PendingFeeItem,
  PaymentHistoryItem,
  DailyCollectionPoint,
  DefaulterItem,
  OverdueFeeDetail,
  StudentExamResult,
  ExamPerformance,
  SubjectPerformance,
} from '@/types/reports.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function buildQueryString(params: object): string {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value))
    }
  }
  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

const BASE_URL = `${API_BASE_URL}/reports`

// ===================
// HELPERS (API response -> web report types)
// ===================
//
// The API serves each report under `/reports/<viewset>/<action>/` with flat
// row-based payloads. The functions below fetch those and reshape them into the
// report types the pages consume. Fields the API does not provide are left at
// neutral values (0, '', null, []).

type Row = Record<string, unknown>

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v))
const pct = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 10000) / 100 : 0
const todayIso = (): string => schoolTodayIso()

async function get<T = Row>(path: string, params?: object): Promise<T> {
  const response = await axios.get(`${BASE_URL}/${path}/${params ? buildQueryString(params) : ''}`, {
    headers: getAuthHeaders(),
  })
  return response.data as T
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>()
  for (const item of items) {
    const k = key(item)
    const list = out.get(k)
    if (list) {list.push(item)} else {out.set(k, [item])}
  }
  return out
}

function ageFrom(dob: unknown): number {
  const d = new Date(str(dob))
  if (Number.isNaN(d.getTime())) {return 0}
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) {age -= 1}
  return age
}

function daysOverdue(due: unknown): number {
  const d = new Date(str(due))
  if (Number.isNaN(d.getTime())) {return 0}
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000))
}

function toStudentItem(r: Row, id: string): StudentReportItem {
  return {
    id,
    admission_number: str(r.admission_number),
    name: str(r.full_name) || `${str(r.first_name)} ${str(r.last_name)}`.trim(),
    date_of_birth: str(r.date_of_birth),
    age: ageFrom(r.date_of_birth),
    gender: str(r.gender),
    class_name: str(r.current_section),
    section_name: null,
    roll_number: r.roll_number && r.roll_number !== 'N/A' ? str(r.roll_number) : null,
    admission_date: str(r.admission_date),
    status: str(r.status),
    parent_name: r.parent_name ? str(r.parent_name) : null,
    parent_contact: r.parent_contact ? str(r.parent_contact) : null,
    address: null,
  }
}

function attendanceCounts(rows: Row[]) {
  const c = { present: 0, absent: 0, late: 0, excused: 0 }
  for (const r of rows) {
    const s = str(r.status) as keyof typeof c
    if (s in c) {c[s] += 1}
  }
  return c
}

// ===================
// STUDENT REPORTS
// ===================

export const studentReportApi = {
  async getStudentList(filters?: StudentReportFilters): Promise<StudentListReport> {
    // API supports: status, section, search (grade/academic_year/ordering are not supported)
    const data = await get<{ results: Row[] }>('student-reports/student_list', {
      status: filters?.status,
      section: filters?.section,
      search: filters?.search,
    })
    let rows = data.results ?? []
    if (filters?.gender) {
      rows = rows.filter((r) => str(r.gender).toLowerCase() === filters.gender!.toLowerCase())
    }
    const students = rows.map((r) => toStudentItem(r, str(r.admission_number)))
    return { total_students: students.length, students }
  },

  async getStudentProfile(studentId: string): Promise<StudentProfileReport> {
    const data = await get<{
      student_info: Row
      attendance_summary: Row
      academic_summary: Row
      fee_summary: Row
    }>(`student-reports/${studentId}/student_profile`)
    const summary = (data.academic_summary ?? {}) as { recent_exams?: Row[]; overall_percentage?: number | null; current_grade?: string; rank?: number | null; exam_count?: number }
    const exams = summary.recent_exams ?? []
    const att = data.attendance_summary ?? {}
    const fee = data.fee_summary ?? {}
    return {
      student: toStudentItem(data.student_info ?? {}, studentId),
      attendance_summary: {
        total_days: num(att.total_days),
        present_days: num(att.present_days),
        absent_days: num(att.absent_days),
        late_days: num(att.late_days),
        attendance_percentage: num(att.attendance_percentage),
      },
      academic_performance: {
        current_grade: str(summary.current_grade ?? exams[0]?.grade),
        overall_percentage: summary.overall_percentage ?? null,
        rank: summary.rank ?? null,
        exam_count: summary.exam_count ?? exams.length,
      },
      fee_summary: {
        total_fees: num(fee.total_fee),
        paid_amount: num(fee.paid_amount),
        pending_amount: num(fee.balance_due),
        overdue_amount: num(fee.overdue_amount),
      },
    }
  },

  async getEnrollmentSummary(academicYearId?: string): Promise<EnrollmentSummaryReport> {
    const data = await get<{
      results: Row[]
      new_admissions?: number
      transfers_out?: number
      gender_distribution?: { male: number; female: number; other: number }
      trend_data?: EnrollmentTrendPoint[]
    }>('student-reports/enrollment_summary', {
      academic_year: academicYearId,
    })
    const rows = data.results ?? []
    const byGrade = groupBy(rows, (r) => str(r.grade))
    const grade_wise_breakdown: GradeEnrollment[] = [...byGrade.entries()].map(([grade, g], i) => ({
      grade_name: grade,
      grade_number: i + 1,
      total_students: g.reduce((a, r) => a + num(r.total_students), 0),
      male: g.reduce((a, r) => a + num(r.male), 0),
      female: g.reduce((a, r) => a + num(r.female), 0),
      sections: g.length,
    }))
    return {
      academic_year: str(rows[0]?.academic_year),
      total_students: grade_wise_breakdown.reduce((a, g) => a + g.total_students, 0),
      new_admissions: num(data.new_admissions),
      transfers_out: num(data.transfers_out),
      grade_wise_breakdown,
      gender_distribution: data.gender_distribution ?? { male: 0, female: 0, other: 0 },
      trend_data: data.trend_data ?? [],
    }
  },
}

// ===================
// ATTENDANCE REPORTS
// ===================

function classBreakdown(rows: Row[]): ClassAttendanceBreakdown[] {
  return [...groupBy(rows, (r) => str(r.section)).entries()].map(([section, g]) => {
    const c = attendanceCounts(g)
    return {
      class_name: section,
      total_students: g.length,
      ...c,
      percentage: pct(c.present + c.late, g.length),
    }
  })
}

export const attendanceReportApi = {
  async getDailyReport(date?: string): Promise<DailyAttendanceReport> {
    const data = await get<{ date?: string; results: Row[] }>('attendance-reports/daily_report', { date })
    const rows = data.results ?? []
    const c = attendanceCounts(rows)
    return {
      date: str(data.date) || date || todayIso(),
      total_students: rows.length,
      ...c,
      attendance_percentage: pct(c.present + c.late, rows.length),
      class_wise_breakdown: classBreakdown(rows),
    }
  },

  async getMonthlySummary(params?: { month?: number; year?: number; academic_year?: string }): Promise<MonthlyAttendanceSummary> {
    const now = new Date()
    const year = params?.year ?? now.getFullYear()
    const month = params?.month ?? now.getMonth() + 1
    // API takes month as YYYY-MM
    const data = await get<{
      results: Row[]
      working_days?: number
      daily_breakdown?: DailyAttendancePoint[]
      trends?: MonthlyAttendanceSummary['trends']
    }>('attendance-reports/monthly_summary', {
      month: `${year}-${String(month).padStart(2, '0')}`,
    })
    const rows = data.results ?? []
    const percentages = rows.map((r) => num(r.attendance_percentage))
    const class_wise_summary: ClassAttendanceBreakdown[] = [...groupBy(rows, (r) => str(r.section)).entries()].map(
      ([section, g]) => {
        const present = g.reduce((a, r) => a + num(r.present_days), 0)
        const absent = g.reduce((a, r) => a + num(r.absent_days), 0)
        const total = g.reduce((a, r) => a + num(r.total_days), 0)
        return {
          class_name: section,
          total_students: g.length,
          present,
          absent,
          late: 0,
          excused: 0,
          percentage: pct(present, total),
        }
      }
    )
    return {
      month,
      year,
      working_days: data.working_days ?? rows.reduce((a, r) => Math.max(a, num(r.total_days)), 0),
      average_attendance_percentage: percentages.length
        ? Math.round((percentages.reduce((a, b) => a + b, 0) / percentages.length) * 100) / 100
        : 0,
      daily_breakdown: data.daily_breakdown ?? [],
      class_wise_summary,
      trends: data.trends ?? {
        best_day: '',
        worst_day: '',
        peak_attendance: percentages.length ? Math.max(...percentages) : 0,
        lowest_attendance: percentages.length ? Math.min(...percentages) : 0,
      },
    }
  },

  async getStudentAttendance(studentId: string, filters?: AttendanceReportFilters): Promise<StudentAttendanceReport> {
    const data = await get<{ student?: string; results: Row[] }>(`attendance-reports/${studentId}/student_attendance`, {
      start_date: filters?.date_from,
      end_date: filters?.date_to,
    })
    const rows = data.results ?? []
    const c = attendanceCounts(rows)
    const monthly_breakdown: MonthlyAttendanceBreakdown[] = [...groupBy(rows, (r) => str(r.date).slice(0, 7)).entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, g]) => {
        const mc = attendanceCounts(g)
        return { month, total: g.length, ...mc, percentage: pct(mc.present + mc.late, g.length) }
      })
    const dates = rows.map((r) => str(r.date)).sort()
    return {
      student_id: studentId,
      student_name: str(data.student),
      admission_number: str(rows[0]?.admission_number),
      class_name: str(rows[0]?.section),
      period: { from: filters?.date_from ?? dates[0] ?? '', to: filters?.date_to ?? dates[dates.length - 1] ?? '' },
      total_days: rows.length,
      present_days: c.present,
      absent_days: c.absent,
      late_days: c.late,
      excused_days: c.excused,
      attendance_percentage: pct(c.present + c.late, rows.length),
      monthly_breakdown,
    }
  },

  async getLowAttendanceAlerts(filters?: AttendanceReportFilters): Promise<LowAttendanceAlertsReport> {
    const data = await get<{ threshold?: number; results: Row[] }>('attendance-reports/low_attendance_alerts', {
      academic_year: filters?.academic_year,
    })
    const threshold = num(data.threshold)
    const alerts: LowAttendanceAlert[] = (data.results ?? []).map((r) => ({
      student_id: str(r.student_id ?? r.admission_number),
      student_name: str(r.student_name),
      admission_number: str(r.admission_number),
      class_name: str(r.section),
      attendance_percentage: num(r.attendance_percentage),
      absent_days: num(r.absent_days),
      total_days: num(r.total_days),
      threshold,
      parent_contact: r.parent_contact ? str(r.parent_contact) : null,
    }))
    return { threshold, period: { from: '', to: '' }, total_alerts: alerts.length, alerts }
  },
}

// ===================
// FEE REPORTS
// ===================

function feeParams(filters?: FeeReportFilters) {
  return {
    start_date: filters?.date_from,
    end_date: filters?.date_to,
    section: filters?.section,
    status: filters?.status,
  }
}

function toPendingItem(r: Row): PendingFeeItem {
  const overdue = str(r.status) === 'overdue' ? daysOverdue(r.due_date) : 0
  return {
    student_id: str(r.student_id ?? r.admission_number),
    student_name: str(r.student_name),
    admission_number: str(r.admission_number),
    class_name: str(r.section),
    fee_name: str(r.fee_category),
    category: str(r.fee_category),
    due_date: str(r.due_date),
    base_amount: num(r.base_amount),
    late_fee: num(r.late_fee_amount),
    total_amount: num(r.final_amount),
    paid_amount: num(r.paid_amount),
    balance_due: num(r.balance_due),
    days_overdue: Number.isFinite(Number(r.days_overdue)) && r.days_overdue !== undefined ? num(r.days_overdue) : overdue,
  }
}

export const feeReportApi = {
  async getCollectionSummary(filters?: FeeReportFilters): Promise<FeeCollectionSummaryReport> {
    const [summary, pending] = await Promise.all([
      get<{
        period: { start_date: string; end_date: string }
        summary: { total_collection: number; payment_count: number; by_payment_method: Row[] }
        category_breakdown?: Row[]
        grade_breakdown?: Row[]
      }>('fee-reports/collection_summary', { start_date: filters?.date_from, end_date: filters?.date_to }),
      get<{ results: Row[] }>('fee-reports/pending_fees', { section: filters?.section }),
    ])
    const collected = num(summary.summary?.total_collection)
    const pendingRows = pending.results ?? []
    const totalPending = pendingRows.reduce((a, r) => a + num(r.balance_due), 0)
    const totalOverdue = pendingRows
      .filter((r) => str(r.status) === 'overdue')
      .reduce((a, r) => a + num(r.balance_due), 0)
    const expected = collected + totalPending
    const methods: PaymentMethodBreakdown[] = (summary.summary?.by_payment_method ?? []).map((m) => ({
      method: str(m.payment_method),
      count: num(m.count),
      amount: num(m.total),
      percentage: pct(num(m.total), collected),
    }))
    return {
      academic_year: '',
      period: { from: str(summary.period?.start_date), to: str(summary.period?.end_date) },
      total_expected: expected,
      total_collected: collected,
      total_pending: totalPending,
      total_overdue: totalOverdue,
      collection_percentage: pct(collected, expected),
      category_wise_breakdown: (summary.category_breakdown ?? []).map((c) => ({
        category_name: str(c.name),
        total_expected: num(c.expected),
        collected: num(c.collected),
        pending: num(c.pending),
        percentage: num(c.percentage),
      })),
      grade_wise_breakdown: (summary.grade_breakdown ?? []).map((g) => ({
        grade_name: str(g.name),
        total_students: num(g.students),
        total_expected: num(g.expected),
        collected: num(g.collected),
        pending: num(g.pending),
        percentage: num(g.percentage),
      })),
      payment_methods_breakdown: methods,
    }
  },

  async getPendingFees(filters?: FeeReportFilters): Promise<PendingFeesReport> {
    const data = await get<{ results: Row[] }>('fee-reports/pending_fees', {
      section: filters?.section,
      status: filters?.status,
    })
    const fees = (data.results ?? []).map(toPendingItem)
    return {
      academic_year: '',
      total_pending: fees.reduce((a, f) => a + f.balance_due, 0),
      student_count: new Set(fees.map((f) => f.admission_number)).size,
      fees,
    }
  },

  async getPaymentHistory(filters?: FeeReportFilters): Promise<PaymentHistoryReport> {
    const data = await get<{ results: Row[] }>('fee-reports/payment_history', feeParams(filters))
    const payments: PaymentHistoryItem[] = (data.results ?? []).map((r) => ({
      payment_id: str(r.receipt_number),
      receipt_number: str(r.receipt_number),
      payment_date: str(r.payment_date),
      student_name: str(r.student_name),
      admission_number: str(r.admission_number),
      fee_name: str(r.fee_category),
      amount: num(r.amount),
      payment_method: str(r.payment_method),
      status: 'completed',
    }))
    const daily_trend: DailyCollectionPoint[] = [...groupBy(payments, (p) => p.payment_date).entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, g]) => ({ date, amount: g.reduce((a, p) => a + p.amount, 0), count: g.length }))
    return {
      period: { from: filters?.date_from ?? '', to: filters?.date_to ?? '' },
      total_payments: payments.length,
      total_amount: payments.reduce((a, p) => a + p.amount, 0),
      payments,
      daily_trend,
    }
  },

  async getDefaultersList(filters?: FeeReportFilters): Promise<DefaultersListReport> {
    const data = await get<{ total_overdue_amount?: number; results: Row[] }>('fee-reports/defaulters_list', {
      days_overdue: filters?.min_days_overdue,
    })
    const defaulters: DefaulterItem[] = [...groupBy(data.results ?? [], (r) => str(r.admission_number)).entries()].map(
      ([admission, g]) => {
        const first = g[0]
        const overdue_fees: OverdueFeeDetail[] = g.map((r) => ({
          fee_name: str(r.fee_category),
          due_date: str(r.due_date),
          amount: num(r.balance_due),
          days_overdue: num(r.days_overdue),
        }))
        return {
          student_id: str(first.student_id ?? admission),
          student_name: str(first.student_name),
          admission_number: admission,
          class_name: str(g[0].section),
          parent_name: str(first.parent_name),
          parent_contact: first.parent_contact ? str(first.parent_contact) : null,
          total_overdue: overdue_fees.reduce((a, f) => a + f.amount, 0),
          oldest_overdue_days: Math.max(...overdue_fees.map((f) => f.days_overdue)),
          overdue_fees,
        }
      }
    )
    return {
      threshold_days: filters?.min_days_overdue ?? 0,
      total_defaulters: defaulters.length,
      total_overdue_amount: num(data.total_overdue_amount),
      defaulters,
    }
  },
}

// ===================
// ACADEMIC REPORTS
// ===================

const PASS_PERCENTAGE = 40

function trendOf(chronologicalPcts: number[]): 'improving' | 'declining' | 'stable' {
  if (chronologicalPcts.length < 2) {return 'stable'}
  const half = Math.floor(chronologicalPcts.length / 2)
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const diff = avg(chronologicalPcts.slice(half)) - avg(chronologicalPcts.slice(0, half))
  return diff > 5 ? 'improving' : diff < -5 ? 'declining' : 'stable'
}

export const academicReportApi = {
  async getExamResults(examId: string, filters?: AcademicReportFilters): Promise<ExamResultsReport> {
    const data = await get<{ results: Row[] }>('academic-reports/exam_results', {
      exam: examId,
      section: filters?.section,
    })
    const rows = data.results ?? []
    const scored = rows.filter((r) => r.percentage !== null && r.percentage !== undefined)
    const pcts = scored.map((r) => num(r.percentage))
    const marks = scored.map((r) => num(r.marks_obtained))
    // Fallback for older servers that do not send `rank`: ordinal rank by percentage
    const ranked = [...scored].sort((a, b) => num(b.percentage) - num(a.percentage))
    const rankOf = new Map(ranked.map((r, i) => [r, i + 1]))
    const subjectName = str(rows[0]?.subject)
    const results: StudentExamResult[] = rows.map((r) => ({
      student_id: str(r.admission_number),
      student_name: str(r.student_name),
      admission_number: str(r.admission_number),
      roll_number: null,
      total_marks: num(r.max_marks),
      obtained_marks: num(r.marks_obtained),
      percentage: num(r.percentage),
      grade: str(r.grade),
      rank: r.rank !== null && r.rank !== undefined ? num(r.rank) : (rankOf.get(r) ?? 0),
      subject_marks: [
        {
          subject_name: str(r.subject),
          max_marks: num(r.max_marks),
          obtained_marks: num(r.marks_obtained),
          grade: str(r.grade),
        },
      ],
    }))
    const passCount = pcts.filter((p) => p >= PASS_PERCENTAGE).length
    return {
      exam_id: examId,
      exam_name: [subjectName, str(rows[0]?.exam_type)].filter(Boolean).join(' - '),
      exam_type: str(rows[0]?.exam_type),
      academic_year: '',
      class_name: str(rows[0]?.section),
      total_students: rows.length,
      average_percentage: pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 100) / 100 : 0,
      highest_marks: marks.length ? Math.max(...marks) : 0,
      lowest_marks: marks.length ? Math.min(...marks) : 0,
      pass_percentage: pct(passCount, pcts.length),
      results,
      subject_wise_analysis: subjectName
        ? [
            {
              subject_name: subjectName,
              total_students: scored.length,
              average_marks: marks.length ? Math.round((marks.reduce((a, b) => a + b, 0) / marks.length) * 100) / 100 : 0,
              highest_marks: marks.length ? Math.max(...marks) : 0,
              lowest_marks: marks.length ? Math.min(...marks) : 0,
              pass_count: passCount,
              fail_count: pcts.length - passCount,
            },
          ]
        : [],
    }
  },

  async getStudentProgress(studentId: string, _filters?: AcademicReportFilters): Promise<StudentProgressReport> {
    const data = await get<{ student?: string; results: Row[] }>(`academic-reports/${studentId}/student_progress`)
    // API returns newest first
    const rows = (data.results ?? []).filter((r) => r.percentage !== null && r.percentage !== undefined)
    const chrono = [...rows].reverse()
    const pcts = chrono.map((r) => num(r.percentage))
    const exam_history: ExamPerformance[] = chrono.map((r) => ({
      exam_name: `${str(r.subject)} - ${str(r.exam_type)}`,
      exam_date: '',
      total_marks: num(r.max_marks),
      obtained_marks: num(r.marks_obtained),
      percentage: num(r.percentage),
      grade: str(r.grade),
      rank: 0,
    }))
    const subject_performance: SubjectPerformance[] = [...groupBy(chrono, (r) => str(r.subject)).entries()].map(
      ([subject, g]) => {
        const ps = g.map((r) => num(r.percentage))
        return {
          subject_name: subject,
          exam_count: g.length,
          average_percentage: Math.round((ps.reduce((a, b) => a + b, 0) / ps.length) * 100) / 100,
          best_percentage: Math.max(...ps),
          worst_percentage: Math.min(...ps),
          trend: trendOf(ps),
        }
      }
    )
    return {
      student_id: studentId,
      student_name: str(data.student),
      admission_number: str(data.results?.[0]?.admission_number),
      class_name: str(data.results?.[0]?.section),
      academic_year: '',
      overall_performance: {
        total_exams: pcts.length,
        average_percentage: pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 100) / 100 : 0,
        best_percentage: pcts.length ? Math.max(...pcts) : 0,
        worst_percentage: pcts.length ? Math.min(...pcts) : 0,
        trend: trendOf(pcts),
      },
      exam_history,
      subject_performance,
    }
  },

  async getSubjectAnalysis(subjectId: string, filters?: AcademicReportFilters): Promise<SubjectAnalysisReport> {
    const data = await get<{
      results: Row[]
      total_exams?: number
      academic_year?: string
      exam_wise_trend?: Row[]
      top_performers?: Row[]
      weak_performers?: Row[]
      grade_wise_performance?: Row[]
      grade_distribution?: Row[]
    }>('academic-reports/subject_analysis', {
      subject: subjectId,
      exam: filters?.exam_id,
      section: filters?.section,
    })
    const rows = data.results ?? []
    const total = rows.reduce((a, r) => a + num(r.total_students), 0)
    const weighted = rows.reduce((a, r) => a + num(r.average_percentage) * num(r.total_students), 0)
    const performer = (r: Row) => ({
      student_id: str(r.student_id),
      student_name: str(r.student_name),
      admission_number: str(r.admission_number),
      class_name: str(r.class_name),
      average_percentage: num(r.average_percentage),
      exams_count: num(r.exams_count),
    })
    return {
      subject_name: str(rows[0]?.exam__subject__name),
      academic_year: str(data.academic_year),
      total_exams: num(data.total_exams),
      total_students: total,
      overall_average: total ? Math.round((weighted / total) * 100) / 100 : 0,
      grade_wise_performance: (data.grade_wise_performance ?? []).map((g) => ({
        grade_name: str(g.grade_name),
        student_count: num(g.student_count),
        average_percentage: num(g.average_percentage),
        pass_percentage: num(g.pass_percentage),
      })),
      grade_distribution: (data.grade_distribution ?? []).map((g) => ({
        grade: str(g.grade),
        count: num(g.count),
        percentage: num(g.percentage),
      })),
      exam_wise_trends: (data.exam_wise_trend ?? []).map((t) => ({
        exam_name: str(t.exam_name),
        exam_date: str(t.exam_date),
        average_marks: num(t.average_marks),
        highest_marks: num(t.highest_marks),
        lowest_marks: num(t.lowest_marks),
        average_percentage: num(t.average_percentage),
        pass_percentage: num(t.pass_percentage),
        total_students: num(t.total_students),
      })),
      top_performers: (data.top_performers ?? []).map(performer),
      weak_performers: (data.weak_performers ?? []).map((r) => ({
        ...performer(r),
        needs_attention: Boolean(r.needs_attention),
      })),
    }
  },

  async getGradeDistribution(filters?: AcademicReportFilters): Promise<GradeDistributionReport> {
    let grades: { grade: string; count: number }[]
    let total: number
    if (filters?.exam_id) {
      const data = await get<{ total_students: number; distribution: Row[] }>('academic-reports/grade_distribution', {
        exam: filters.exam_id,
        section: filters.section,
      })
      grades = (data.distribution ?? []).map((d) => ({ grade: str(d.grade) || 'Ungraded', count: num(d.count) }))
      total = num(data.total_students)
    } else {
      // No exam selected: school-wide distribution from the marks analytics endpoint
      const response = await axios.get(`${API_BASE_URL}/academics/student-marks/analytics/grade-distribution/`, {
        headers: getAuthHeaders(),
      })
      const data = response.data as { total_students?: number; grades: Row[] }
      grades = (data.grades ?? []).map((d) => ({ grade: str(d.grade), count: num(d.count) }))
      total = num(data.total_students)
    }
    return {
      academic_year: '',
      exam_name: '',
      total_students: total,
      distribution: grades.map((g) => ({
        grade: g.grade,
        count: g.count,
        percentage: pct(g.count, total),
        min_marks: 0,
        max_marks: 0,
      })),
      subject_wise_distribution: [],
    }
  },
}

// ===================
// DASHBOARD
// ===================

export const dashboardApi = {
  async getAdminDashboard(_academicYearId?: string): Promise<AdminDashboard> {
    const d = await get<Row & { recent_activities?: RecentActivity[]; upcoming_events?: UpcomingEvent[] }>(
      'dashboard/admin_dashboard'
    )
    const attendance = d.today_attendance_percentage === null ? 0 : num(d.today_attendance_percentage)
    const collected = num(d.monthly_fee_collection)
    const pending = num(d.pending_fee_amount)
    return {
      overview: {
        total_students: num(d.total_students),
        total_staff: num(d.total_staff),
        total_classes: num(d.total_sections),
        academic_year: str(d.academic_year),
      },
      today_stats: {
        date: todayIso(),
        attendance_percentage: attendance,
        present_students: num(d.today_present),
        absent_students: num(d.today_absent),
        late_students: num(d.today_late),
      },
      fee_stats: {
        total_expected: collected + pending,
        total_collected: collected,
        collection_percentage: pct(collected, collected + pending),
        pending_payments: 0,
      },
      recent_activities: d.recent_activities ?? [],
      upcoming_events: d.upcoming_events ?? [],
      quick_stats: {
        students: { total: num(d.total_students), active: num(d.active_students), new_this_month: 0, trend: 0 },
        attendance: {
          today_percentage: attendance,
          month_average: 0,
          low_attendance_count: num(d.low_attendance_students),
          trend: 0,
        },
        fees: { collection_percentage: pct(collected, collected + pending), pending_amount: pending, overdue_count: 0, trend: 0 },
        academics: { average_performance: 0, upcoming_exams: 0, pending_results: 0, trend: 0 },
      },
    }
  },

  async getTeacherDashboard(_teacherId?: string): Promise<TeacherDashboard> {
    // The API always returns the dashboard of the logged-in teacher
    const d = await get<{
      teacher_id?: string | null
      teacher_name?: string
      sections?: Row[]
      assignments?: Row[]
      schedule?: Row[]
      tasks?: Row[]
      upcoming_exams?: Row[]
      recent_exams?: Row[]
      performance_summary?: Row
    }>('dashboard/teacher_dashboard')
    const sections = d.sections ?? []
    const perf = d.performance_summary ?? {}
    const exam = (e: Row) => ({
      exam_id: str(e.exam_id),
      exam_name: str(e.exam_name),
      class_name: str(e.class_name),
      subject_name: str(e.subject_name),
      exam_date: str(e.exam_date),
      total_students: num(e.total_students),
      evaluated: num(e.evaluated),
      pending: num(e.pending),
    })
    const priority = (p: unknown): 'high' | 'medium' | 'low' => (p === 'high' || p === 'low' ? p : 'medium')
    return {
      teacher_id: str(d.teacher_id),
      teacher_name: str(d.teacher_name),
      assigned_classes: (d.assignments ?? []).map((a) => ({
        class_id: str(a.section_id),
        class_name: str(a.class_name),
        section_name: null,
        subject_name: str(a.subject_name),
        total_students: num(a.total_students),
        average_attendance: a.average_attendance === null || a.average_attendance === undefined ? null : num(a.average_attendance),
      })),
      today_schedule: (d.schedule ?? []).map((s) => ({
        period: num(s.period),
        subject_name: str(s.subject_name),
        class_name: str(s.class_name),
        time_slot: str(s.time_slot),
        room_number: s.room ? str(s.room) : null,
        is_substitution: Boolean(s.is_substitution),
      })),
      pending_tasks: (d.tasks ?? []).map((t) => ({
        task_type: str(t.task_type),
        description: str(t.description),
        due_date: str(t.due_date),
        priority: priority(t.priority),
        section_id: t.section_id ? str(t.section_id) : null,
        exam_id: t.exam_id ? str(t.exam_id) : null,
      })),
      recent_exams: (d.recent_exams ?? []).map(exam),
      upcoming_exams: (d.upcoming_exams ?? []).map(exam),
      student_performance_summary: {
        total_students: sections.reduce((a, s) => a + num(s.total_students), 0),
        average_percentage: perf.average_percentage === null || perf.average_percentage === undefined ? null : num(perf.average_percentage),
        pass_rate: perf.pass_rate === null || perf.pass_rate === undefined ? null : num(perf.pass_rate),
        exams_considered: num(perf.exams_considered),
        excellent_count: num(perf.excellent_count),
        good_count: num(perf.good_count),
        average_count: num(perf.average_count),
        needs_improvement_count: num(perf.needs_improvement_count),
      },
    }
  },

  async getQuickStats(): Promise<QuickStats> {
    const d = await get('dashboard/quick_stats')
    return {
      students: { total: num(d.total_students), active: num(d.total_students), new_this_month: 0, trend: 0 },
      attendance: { today_percentage: 0, month_average: 0, low_attendance_count: 0, trend: 0 },
      fees: { collection_percentage: 0, pending_amount: 0, overdue_count: num(d.pending_fees_count), trend: 0 },
      academics: { average_performance: 0, upcoming_exams: 0, pending_results: 0, trend: 0 },
    }
  },
}

// ===================
// EXPORT
// ===================
//
// Server-side export: POST /reports/export/ streams back a PDF, XLSX or CSV
// file. It is wrapped in a blob URL so callers can trigger a normal download.

const EXPORT_EXTENSIONS: Record<string, string> = { pdf: 'pdf', excel: 'xlsx', csv: 'csv' }

export const exportApi = {
  async exportReport(request: ExportRequest): Promise<ExportResponse> {
    const response = await axios.post(`${BASE_URL}/export/`, request, {
      headers: getAuthHeaders(),
      responseType: 'blob',
    })
    const generated_at = new Date().toISOString()
    return {
      file_url: URL.createObjectURL(response.data as Blob),
      file_name: `${request.report_type}-report-${generated_at.slice(0, 10)}.${EXPORT_EXTENSIONS[request.format] ?? 'csv'}`,
      format: request.format,
      generated_at,
      expires_at: '',
    }
  },

  async downloadReport(fileUrl: string): Promise<Blob> {
    const response = await axios.get(fileUrl, {
      headers: fileUrl.startsWith('blob:') ? {} : getAuthHeaders(),
      responseType: 'blob',
    })
    return response.data
  },
}

// ===================
// COMBINED API EXPORT
// ===================

export const reportsApi = {
  student: studentReportApi,
  attendance: attendanceReportApi,
  fee: feeReportApi,
  academic: academicReportApi,
  dashboard: dashboardApi,
  export: exportApi,
}

export default reportsApi
