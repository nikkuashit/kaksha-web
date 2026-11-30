/**
 * Exam Management Types
 * TypeScript types for exam-related data structures
 */

// ============================================================================
// Exam Type
// ============================================================================

export interface ExamType {
  id: string
  name: string
  code: string
  description: string
  default_max_marks: number
  weightage: number
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ExamTypeCreate {
  name: string
  code: string
  description?: string
  default_max_marks: number
  weightage?: number
  display_order?: number
  is_active?: boolean
}

export type ExamTypeUpdate = Partial<ExamTypeCreate>

// ============================================================================
// Grading Scale & Range
// ============================================================================

export interface GradeRange {
  id: string
  grade: string
  min_percentage: number
  max_percentage: number
  grade_point: number
  description: string
}

export interface GradeRangeCreate {
  grade: string
  min_percentage: number
  max_percentage: number
  grade_point?: number
  description?: string
}

export interface GradingScale {
  id: string
  name: string
  description: string
  is_default: boolean
  is_active: boolean
  ranges: GradeRange[]
  created_at: string
  updated_at: string
}

export interface GradingScaleCreate {
  name: string
  description?: string
  is_default?: boolean
  is_active?: boolean
}

export type GradingScaleUpdate = Partial<GradingScaleCreate>

// ============================================================================
// Exam
// ============================================================================

export interface ExamListItem {
  id: string
  name: string
  exam_type: string
  exam_type_name: string
  academic_year: string
  academic_year_name: string
  class_assigned: string | null
  class_name: string | null
  subject: string
  subject_name: string
  max_marks: number
  passing_marks: number
  exam_date: string
  is_published: boolean
  is_locked: boolean
  is_active: boolean
  marks_entered_count: number
  total_students: number
  created_at: string
  updated_at: string
}

export interface ExamStudentMark {
  student_id: string
  student_name: string
  roll_number: string
  marks_obtained: number | null
  is_absent: boolean
  percentage: number | null
  grade: string | null
  remarks: string
}

export interface ExamDetail extends ExamListItem {
  marks: ExamStudentMark[]
}

export interface ExamCreate {
  name: string
  exam_type: string
  academic_year: string
  class_assigned?: string
  subject: string
  max_marks: number
  passing_marks: number
  exam_date: string
}

export interface ExamUpdate {
  name?: string
  max_marks?: number
  passing_marks?: number
  exam_date?: string
  is_published?: boolean
  is_locked?: boolean
  is_active?: boolean
}

// ============================================================================
// Student Marks
// ============================================================================

export interface StudentMark {
  id: string
  exam: string
  student: string
  student_name: string
  roll_number: string
  marks_obtained: number | null
  is_absent: boolean
  percentage: number | null
  grade: string | null
  remarks: string
  entered_by: string | null
  entered_by_name: string | null
  created_at: string
  updated_at: string
}

export interface StudentMarkCreate {
  exam: string
  student: string
  marks_obtained: number | null
  is_absent?: boolean
  remarks?: string
}

export interface StudentMarkUpdate {
  marks_obtained?: number | null
  is_absent?: boolean
  remarks?: string
}

export interface BulkMarkEntry {
  student_id: string
  marks_obtained: number | null
  is_absent?: boolean
  remarks?: string
}

export interface ExamMarkEntry {
  student_id: string
  student_name: string
  roll_number: string
  marks_obtained: number | null
  is_absent: boolean
  percentage: number | null
  grade: string | null
  remarks: string
  mark_id: string | null
}

// ============================================================================
// Filter & Query Types
// ============================================================================

export interface ExamFilters {
  exam_type?: string
  academic_year?: string
  class?: string
  subject?: string
  is_published?: boolean
  is_locked?: boolean
  is_active?: boolean
  teacher?: string
}

export interface StudentMarkFilters {
  exam_id?: string
  student?: string
}

export interface ExamTypeFilters {
  is_active?: boolean
}

export interface GradingScaleFilters {
  is_active?: boolean
  is_default?: boolean
}

// ============================================================================
// API Response Types
// ============================================================================

export interface PaginatedExams {
  count: number
  next: string | null
  previous: string | null
  results: ExamListItem[]
}

export interface PaginatedStudentMarks {
  count: number
  next: string | null
  previous: string | null
  results: StudentMark[]
}

// ============================================================================
// Report Card Types
// ============================================================================

export interface SubjectResult {
  subject_id: string
  subject_name: string
  max_marks: number
  marks_obtained: number | null
  percentage: number | null
  grade: string | null
  is_absent: boolean
}

export interface ExamTypeResult {
  exam_type_id: string
  exam_type_name: string
  weightage: number
  subjects: SubjectResult[]
  total_marks: number
  marks_obtained: number
  percentage: number
  grade: string | null
}

export interface StudentReportCard {
  student_id: string
  student_name: string
  roll_number: string
  class_name: string
  section_name: string
  academic_year: string
  exam_results: ExamTypeResult[]
  overall_percentage: number
  overall_grade: string | null
  rank: number | null
  attendance_percentage: number | null
  remarks: string
}

// ============================================================================
// Analytics Types
// ============================================================================

export interface ExamAnalytics {
  exam_id: string
  exam_name: string
  total_students: number
  marks_entered: number
  pending_marks: number
  average_marks: number
  highest_marks: number
  lowest_marks: number
  pass_count: number
  fail_count: number
  pass_percentage: number
  grade_distribution: {
    grade: string
    count: number
    percentage: number
  }[]
}

export interface ClassExamSummary {
  class_id: string
  class_name: string
  exams_count: number
  completed_exams: number
  pending_exams: number
  average_class_score: number
  top_performer: {
    student_id: string
    student_name: string
    percentage: number
  } | null
}
