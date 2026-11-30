/**
 * TypeScript types for Grades/Exam system
 */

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

export interface GradeRange {
  id: string
  grading_scale: string
  grade: string
  min_percentage: number
  max_percentage: number
  grade_point: number | null
  description: string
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

export interface Exam {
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
  passing_marks: number | null
  exam_date: string | null
  is_published: boolean
  is_locked: boolean
  is_active: boolean
  marks_entered_count?: number
  total_students?: number
  created_at: string
  updated_at: string
}

export interface ExamCreatePayload {
  exam_type: string
  academic_year: string
  class_assigned?: string
  subject: string
  name?: string
  max_marks: number
  passing_marks?: number
  exam_date?: string
}

export interface StudentMark {
  id: string
  exam: string
  exam_name: string
  student: string
  student_name: string
  student_roll_number: string
  marks_obtained: number | null
  is_absent: boolean
  percentage: number | null
  grade: string
  remarks: string
  entered_by: string | null
  entered_by_name: string | null
  created_at: string
  updated_at: string
}

export interface MarkEntry {
  student_id: string
  marks_obtained?: number | null
  is_absent?: boolean
  remarks?: string
}

export interface BulkMarksPayload {
  exam_id: string
  marks: MarkEntry[]
}

export interface BulkMarksResponse {
  message: string
  created: number
  updated: number
}

export interface ExamStudentMark {
  student_id: string
  student_name: string
  roll_number: string
  marks_obtained: number | null
  is_absent: boolean
  percentage: number | null
  grade: string
  remarks: string
  mark_id: string | null
}

export interface ExamMarksStats {
  total_students: number
  marks_entered: number
  pending: number
  average: number
  highest: number
  lowest: number
}

export interface ExamMarksResponse {
  exam_id: string
  exam_name: string
  class_name: string
  subject_name: string
  max_marks: number
  passing_marks: number | null
  stats: ExamMarksStats
  students: ExamStudentMark[]
}

// Analytics types
export interface GradeDistribution {
  grade: string
  count: number
  percentage: number
}

export interface ClassPerformanceAnalytics {
  class_id: string
  class_name: string
  total_students: number
  students_appeared: number
  average: number
  highest: number
  lowest: number
  pass_percentage: number
  grade_distribution: GradeDistribution[]
}

export interface SubjectPerformance {
  subject_id: string
  subject_name: string
  average: number
  highest: number
  lowest: number
  students_count: number
}

export interface SubjectComparisonAnalytics {
  class_id: string
  subjects: SubjectPerformance[]
}

export interface StudentExamProgress {
  exam_id: string
  exam_name: string
  exam_type: string
  subject: string
  date: string | null
  marks_obtained: number | null
  max_marks: number
  percentage: number | null
  grade: string
  is_absent: boolean
}

export interface StudentProgressAnalytics {
  student_id: string
  student_name: string
  class_name: string
  exams: StudentExamProgress[]
}

export interface GradeDistributionAnalytics {
  total_students: number
  grades: GradeDistribution[]
}

export interface MarkAuditLog {
  id: string
  student_mark: string
  old_marks: number | null
  new_marks: number | null
  old_grade: string
  new_grade: string
  reason: string
  changed_by: string | null
  changed_by_name: string | null
  created_at: string
}

// Filter types
export interface ExamFilters {
  exam_type?: string
  academic_year?: string
  class_id?: string
  subject?: string
  is_published?: boolean
  is_locked?: boolean
  is_active?: boolean
  teacher?: string
}

export interface GradesFilters {
  exam?: string
  student?: string
  class_id?: string
}
