/**
 * Reports & Analytics Types
 * TypeScript interfaces for reports, dashboards, and analytics
 */

// ===================
// ENUMS
// ===================

export type ReportType = 'student' | 'attendance' | 'fee' | 'academic' | 'staff'
export type ReportFormat = 'pdf' | 'excel' | 'csv'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type FeeStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'waived'

// ===================
// REPORT TEMPLATES
// ===================

export interface ReportTemplate {
  id: string
  name: string
  type: ReportType
  description?: string
  columns: string[]
  filters: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface GeneratedReport {
  id: string
  template: string
  template_name: string
  format: ReportFormat
  file_url: string
  generated_by: string
  generated_by_name: string
  generated_at: string
  filters_applied: Record<string, unknown>
}

// ===================
// STUDENT REPORTS
// ===================

export interface StudentListReport {
  total_students: number
  students: StudentReportItem[]
}

export interface StudentReportItem {
  id: string
  admission_number: string
  name: string
  date_of_birth: string
  age: number
  gender: string
  class_name: string
  section_name: string | null
  roll_number: string | null
  admission_date: string
  status: string
  parent_name: string | null
  parent_contact: string | null
  address: string | null
}

export interface StudentProfileReport {
  student: StudentReportItem
  attendance_summary: {
    total_days: number
    present_days: number
    absent_days: number
    late_days: number
    attendance_percentage: number
  }
  academic_performance: {
    current_grade: string
    overall_percentage: number | null
    rank: number | null
    exam_count: number
  }
  fee_summary: {
    total_fees: number
    paid_amount: number
    pending_amount: number
    overdue_amount: number
  }
}

export interface EnrollmentSummaryReport {
  academic_year: string
  total_students: number
  new_admissions: number
  transfers_out: number
  grade_wise_breakdown: GradeEnrollment[]
  gender_distribution: {
    male: number
    female: number
    other: number
  }
  trend_data: EnrollmentTrendPoint[]
}

export interface GradeEnrollment {
  grade_name: string
  grade_number: number
  total_students: number
  male: number
  female: number
  sections: number
}

export interface EnrollmentTrendPoint {
  month: string
  year: number
  total: number
  new: number
  left: number
}

// ===================
// ATTENDANCE REPORTS
// ===================

export interface DailyAttendanceReport {
  date: string
  total_students: number
  present: number
  absent: number
  late: number
  excused: number
  attendance_percentage: number
  class_wise_breakdown: ClassAttendanceBreakdown[]
}

export interface ClassAttendanceBreakdown {
  class_name: string
  total_students: number
  present: number
  absent: number
  late: number
  excused: number
  percentage: number
}

export interface MonthlyAttendanceSummary {
  month: number
  year: number
  working_days: number
  average_attendance_percentage: number
  daily_breakdown: DailyAttendancePoint[]
  class_wise_summary: ClassAttendanceBreakdown[]
  trends: {
    best_day: string
    worst_day: string
    peak_attendance: number
    lowest_attendance: number
  }
}

export interface DailyAttendancePoint {
  date: string
  day: string
  total: number
  present: number
  absent: number
  late: number
  excused: number
  percentage: number
}

export interface StudentAttendanceReport {
  student_id: string
  student_name: string
  admission_number: string
  class_name: string
  period: {
    from: string
    to: string
  }
  total_days: number
  present_days: number
  absent_days: number
  late_days: number
  excused_days: number
  attendance_percentage: number
  monthly_breakdown: MonthlyAttendanceBreakdown[]
}

export interface MonthlyAttendanceBreakdown {
  month: string
  total: number
  present: number
  absent: number
  late: number
  excused: number
  percentage: number
}

export interface LowAttendanceAlert {
  student_id: string
  student_name: string
  admission_number: string
  class_name: string
  attendance_percentage: number
  absent_days: number
  total_days: number
  threshold: number
  parent_contact: string | null
}

export interface LowAttendanceAlertsReport {
  threshold: number
  period: {
    from: string
    to: string
  }
  total_alerts: number
  alerts: LowAttendanceAlert[]
}

// ===================
// FEE REPORTS
// ===================

export interface FeeCollectionSummaryReport {
  academic_year: string
  period: {
    from: string
    to: string
  }
  total_expected: number
  total_collected: number
  total_pending: number
  total_overdue: number
  collection_percentage: number
  category_wise_breakdown: CategoryFeeBreakdown[]
  grade_wise_breakdown: GradeFeeBreakdown[]
  payment_methods_breakdown: PaymentMethodBreakdown[]
}

export interface CategoryFeeBreakdown {
  category_name: string
  total_expected: number
  collected: number
  pending: number
  percentage: number
}

export interface GradeFeeBreakdown {
  grade_name: string
  total_students: number
  total_expected: number
  collected: number
  pending: number
  percentage: number
}

export interface PaymentMethodBreakdown {
  method: string
  count: number
  amount: number
  percentage: number
}

export interface PendingFeesReport {
  academic_year: string
  total_pending: number
  student_count: number
  fees: PendingFeeItem[]
}

export interface PendingFeeItem {
  student_id: string
  student_name: string
  admission_number: string
  class_name: string
  fee_name: string
  category: string
  due_date: string
  base_amount: number
  late_fee: number
  total_amount: number
  paid_amount: number
  balance_due: number
  days_overdue: number
}

export interface PaymentHistoryReport {
  period: {
    from: string
    to: string
  }
  total_payments: number
  total_amount: number
  payments: PaymentHistoryItem[]
  daily_trend: DailyCollectionPoint[]
}

export interface PaymentHistoryItem {
  payment_id: string
  receipt_number: string
  payment_date: string
  student_name: string
  admission_number: string
  fee_name: string
  amount: number
  payment_method: string
  status: string
}

export interface DailyCollectionPoint {
  date: string
  amount: number
  count: number
}

export interface DefaultersListReport {
  threshold_days: number
  total_defaulters: number
  total_overdue_amount: number
  defaulters: DefaulterItem[]
}

export interface DefaulterItem {
  student_id: string
  student_name: string
  admission_number: string
  class_name: string
  parent_name: string
  parent_contact: string | null
  total_overdue: number
  oldest_overdue_days: number
  overdue_fees: OverdueFeeDetail[]
}

export interface OverdueFeeDetail {
  fee_name: string
  due_date: string
  amount: number
  days_overdue: number
}

// ===================
// ACADEMIC REPORTS
// ===================

export interface ExamResultsReport {
  exam_id: string
  exam_name: string
  exam_type: string
  academic_year: string
  class_name: string
  total_students: number
  average_percentage: number
  highest_marks: number
  lowest_marks: number
  pass_percentage: number
  results: StudentExamResult[]
  subject_wise_analysis: SubjectAnalysis[]
}

export interface StudentExamResult {
  student_id: string
  student_name: string
  admission_number: string
  roll_number: string | null
  total_marks: number
  obtained_marks: number
  percentage: number
  grade: string
  rank: number
  subject_marks: SubjectMark[]
}

export interface SubjectMark {
  subject_name: string
  max_marks: number
  obtained_marks: number
  grade: string
}

export interface SubjectAnalysis {
  subject_name: string
  total_students: number
  average_marks: number
  highest_marks: number
  lowest_marks: number
  pass_count: number
  fail_count: number
}

export interface StudentProgressReport {
  student_id: string
  student_name: string
  admission_number: string
  class_name: string
  academic_year: string
  overall_performance: {
    total_exams: number
    average_percentage: number
    best_percentage: number
    worst_percentage: number
    trend: 'improving' | 'declining' | 'stable'
  }
  exam_history: ExamPerformance[]
  subject_performance: SubjectPerformance[]
}

export interface ExamPerformance {
  exam_name: string
  exam_date: string
  total_marks: number
  obtained_marks: number
  percentage: number
  grade: string
  rank: number
}

export interface SubjectPerformance {
  subject_name: string
  exam_count: number
  average_percentage: number
  best_percentage: number
  worst_percentage: number
  trend: 'improving' | 'declining' | 'stable'
}

export interface SubjectAnalysisReport {
  subject_name: string
  academic_year: string
  total_exams: number
  total_students: number
  overall_average: number
  grade_wise_performance: GradeSubjectPerformance[]
  /** Letter-grade (A+, B, ...) counts across the published results in scope */
  grade_distribution: LetterGradeCount[]
  exam_wise_trends: ExamWiseTrend[]
  top_performers: TopPerformer[]
  weak_performers: WeakPerformer[]
}

export interface GradeSubjectPerformance {
  grade_name: string
  student_count: number
  average_percentage: number
  pass_percentage: number
}

export interface LetterGradeCount {
  grade: string
  count: number
  percentage: number
}

export interface ExamWiseTrend {
  exam_name: string
  exam_date: string
  average_marks: number
  highest_marks: number
  lowest_marks: number
  average_percentage: number
  pass_percentage: number
  total_students: number
}

export interface TopPerformer {
  student_id: string
  student_name: string
  admission_number?: string
  class_name: string
  average_percentage: number
  exams_count?: number
}

export interface WeakPerformer {
  student_id: string
  student_name: string
  admission_number?: string
  class_name: string
  average_percentage: number
  needs_attention: boolean
}

export interface GradeDistributionReport {
  academic_year: string
  exam_name: string
  total_students: number
  distribution: GradeDistribution[]
  subject_wise_distribution: SubjectGradeDistribution[]
}

export interface GradeDistribution {
  grade: string
  count: number
  percentage: number
  min_marks: number
  max_marks: number
}

export interface SubjectGradeDistribution {
  subject_name: string
  distribution: GradeDistribution[]
}

// ===================
// DASHBOARD STATS
// ===================

export interface AdminDashboard {
  overview: {
    total_students: number
    total_staff: number
    total_classes: number
    academic_year: string
  }
  today_stats: {
    date: string
    attendance_percentage: number
    present_students: number
    absent_students: number
    late_students: number
  }
  fee_stats: {
    total_expected: number
    total_collected: number
    collection_percentage: number
    pending_payments: number
  }
  recent_activities: RecentActivity[]
  upcoming_events: UpcomingEvent[]
  quick_stats: QuickStats
}

export interface TeacherDashboard {
  teacher_id: string
  teacher_name: string
  assigned_classes: AssignedClass[]
  today_schedule: TodaySchedule[]
  pending_tasks: PendingTask[]
  /** Exams of the teacher's classes held in the last 30 days, with marks-entry progress */
  recent_exams: RecentExam[]
  /** Exams of the teacher's classes in the next 30 days */
  upcoming_exams: RecentExam[]
  student_performance_summary: StudentPerformanceSummary
}

export interface AssignedClass {
  class_id: string
  class_name: string
  section_name: string | null
  subject_name: string
  total_students: number
  /** Last 30 days, percent present; null when nothing was recorded */
  average_attendance: number | null
}

export interface TodaySchedule {
  period: number
  subject_name: string
  class_name: string
  time_slot: string
  room_number: string | null
  is_substitution?: boolean
}

export interface PendingTask {
  task_type: 'attendance' | 'marks' | 'substitution' | string
  description: string
  due_date: string
  priority: 'high' | 'medium' | 'low'
  section_id?: string | null
  exam_id?: string | null
}

export interface RecentExam {
  exam_id?: string
  exam_name: string
  class_name: string
  subject_name: string
  exam_date: string
  total_students: number
  evaluated: number
  pending: number
}

export interface StudentPerformanceSummary {
  total_students: number
  /** Average % over the latest published exam of each class/subject; null when none are published */
  average_percentage: number | null
  /** Percent of those results at or above the passing marks; null when none */
  pass_rate: number | null
  exams_considered: number
  excellent_count: number
  good_count: number
  average_count: number
  needs_improvement_count: number
}

export interface QuickStats {
  students: {
    total: number
    active: number
    new_this_month: number
    trend: number
  }
  attendance: {
    today_percentage: number
    month_average: number
    low_attendance_count: number
    trend: number
  }
  fees: {
    collection_percentage: number
    pending_amount: number
    overdue_count: number
    trend: number
  }
  academics: {
    average_performance: number
    upcoming_exams: number
    pending_results: number
    trend: number
  }
}

export interface RecentActivity {
  id: string
  type: 'admission' | 'payment' | 'exam' | 'attendance' | 'other'
  description: string
  timestamp: string
  user_name: string | null
}

export interface UpcomingEvent {
  id: string
  title: string
  date: string
  time: string | null
  type: string
  description: string
}

// ===================
// FILTERS
// ===================

export interface StudentReportFilters {
  academic_year?: string
  grade?: string
  section?: string
  status?: string
  gender?: string
  search?: string
  ordering?: string
}

export interface AttendanceReportFilters {
  date_from?: string
  date_to?: string
  academic_year?: string
  grade?: string
  section?: string
  status?: AttendanceStatus
  student_id?: string
}

export interface FeeReportFilters {
  academic_year?: string
  grade?: string
  section?: string
  category?: string
  status?: FeeStatus
  date_from?: string
  date_to?: string
  min_days_overdue?: number
}

export interface AcademicReportFilters {
  academic_year?: string
  exam_id?: string
  grade?: string
  section?: string
  subject?: string
  student_id?: string
}

// ===================
// EXPORT
// ===================

export interface ExportRequest {
  report_type: ReportType
  format: ReportFormat
  /** Any of the report filter interfaces (they have no index signature, so not Record<string, unknown>). */
  filters: object
  columns?: string[]
  template_id?: string
}

export interface ExportResponse {
  file_url: string
  file_name: string
  format: ReportFormat
  generated_at: string
  expires_at: string
}
