/**
 * Parent Dashboard Types
 *
 * Type definitions for parent dashboard analytics.
 *
 * Requirements (FR49-FR52):
 * - FR49: Parents view child attendance trends
 * - FR50: Parents view academic performance
 * - FR51: Compare performance across subjects
 * - FR52: View fee payment status
 */

// =============================================================================
// CHILD INFO
// =============================================================================

export interface ChildInfo {
  id: string
  name: string
  admission_number: string
  section: string | null
  grade: string | null
  photo_url: string | null
  status: string
}

export interface MyChildrenResponse {
  children: ChildInfo[]
  count: number
}

// =============================================================================
// ATTENDANCE
// =============================================================================

export interface AttendanceSummary {
  total_days: number
  present: number
  absent: number
  late: number
  excused: number
  attendance_percentage: number
}

export interface MonthlyTrend {
  month: number
  total: number
  present: number
  absent: number
  percentage: number
}

export interface RecentAbsence {
  date: string
  session_type: string
  remarks: string
}

export interface DailyAttendanceRecord {
  date: string
  status: 'present' | 'absent' | 'late' | 'excused' | string
}

export interface ChildAttendanceResponse {
  student_id: string
  student_name: string
  records?: DailyAttendanceRecord[]
  summary: AttendanceSummary
  monthly_trend: MonthlyTrend[]
  recent_absences: RecentAbsence[]
}

// =============================================================================
// ACADEMICS
// =============================================================================

export interface OverallAcademics {
  average_percentage: number
  highest_percentage: number
  lowest_percentage: number
  total_exams: number
}

export interface SubjectPerformance {
  subject_id: string
  subject_name: string
  average: number
  highest: number
  lowest: number
  exams_taken: number
}

export interface ExamResult {
  exam_id: string
  exam_name: string
  exam_type: string
  subject: string
  date: string | null
  marks_obtained: number | null
  max_marks: number
  percentage: number | null
  grade: string | null
  is_absent: boolean
  remarks: string
}

export interface GradeDistribution {
  grade: string
  count: number
}

export interface ChildAcademicsResponse {
  student_id: string
  student_name: string
  overall: OverallAcademics
  subject_performance: SubjectPerformance[]
  exam_results: ExamResult[]
  grade_distribution: GradeDistribution[]
}

// =============================================================================
// FEES
// =============================================================================

export interface FeeSummary {
  total_fees: number
  total_paid: number
  total_pending: number
  payment_percentage: number
}

export interface FeeBreakdown {
  id: string
  fee_type: string
  amount_due: number
  amount_paid: number
  late_fee_amount?: number
  balance: number
  status: string
  due_date: string | null
}

export interface RecentPayment {
  id: string
  amount: number
  payment_date: string
  payment_method: string
  receipt_number: string
}

export interface ChildFeesResponse {
  student_id: string
  student_name: string
  summary: FeeSummary
  fee_breakdown: FeeBreakdown[]
  recent_payments: RecentPayment[]
  message?: string
}

// =============================================================================
// DASHBOARD OVERVIEW
// =============================================================================

export interface DashboardStudent {
  id: string
  name: string
  admission_number: string
  section: string | null
  grade: string | null
  photo_url: string | null
}

export interface DashboardAttendance {
  current_month_percentage: number
  present_days: number
  total_days: number
}

export interface RecentResult {
  exam_name: string
  subject: string
  marks: number | null
  max_marks: number
  percentage: number | null
  grade: string | null
  date: string | null
}

export interface DashboardAcademics {
  overall_average: number
  recent_results: RecentResult[]
}

export interface DashboardFees {
  pending_amount: number
}

export interface ChildDashboardResponse {
  student: DashboardStudent
  attendance: DashboardAttendance
  academics: DashboardAcademics
  fees: DashboardFees
}

// =============================================================================
// API PARAMS
// =============================================================================

export interface AttendanceParams {
  academic_year?: string
  month?: number
  year?: number
}

export interface AcademicsParams {
  academic_year?: string
  exam_type?: string
}

export interface FeesParams {
  academic_year?: string
}

// =============================================================================
// DOCUMENTS (PDF downloads)
// =============================================================================

export interface ChildDocumentsResponse {
  report_cards: { id: string; term: string; academic_year: string | null; download_path: string }[]
  certificates: { id: string; title: string; issued_date: string | null; download_path: string }[]
  id_card: { card_number: string; status: string; download_path: string } | null
  receipts: {
    payment_id: string
    receipt_number: string
    amount: string
    payment_date: string
    download_path: string
  }[]
}
