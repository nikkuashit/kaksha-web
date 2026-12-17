/**
 * TypeScript types for Attendance system
 */

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

export interface AttendanceSession {
  id: string
  name: string
  code: string
  start_time: string | null
  end_time: string | null
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AttendanceSettings {
  id: string
  low_attendance_threshold: number
  allow_backdated_entry: boolean
  max_backdated_days: number
  notify_parents_on_absent: boolean
  created_at: string
  updated_at: string
}

export interface AttendanceRecord {
  id: string
  student: string
  student_name: string
  student_roll_number: string
  class_assigned: string
  class_name: string
  academic_year: string
  academic_year_name: string
  session: string | null
  session_name: string | null
  date: string
  status: AttendanceStatus
  remarks: string
  marked_by: string | null
  marked_by_name: string | null
  created_at: string
  updated_at: string
}

export interface AttendanceRecordCreate {
  student_id: string
  status: AttendanceStatus
  remarks?: string
}

export interface BulkAttendancePayload {
  section_id: string
  date: string
  session_id?: string
  attendance_records: AttendanceRecordCreate[]
}

export interface BulkAttendanceResponse {
  message: string
  created: number
  updated: number
}

export interface ClassAttendanceStudent {
  student_id: string
  student_name: string
  roll_number: string
  photo_url: string | null
  gender: 'male' | 'female' | 'other' | null
  desk_row: number | null
  desk_column: number | null
  desk_position: number | null
  status: AttendanceStatus | null
  remarks: string
  attendance_id: string | null
  /** Approved student leave covers this date (informational; never changes the mark). */
  on_leave?: boolean
}

export interface ClassAttendanceResponse {
  class_id: string
  class_name: string
  date: string
  total_students: number
  marked_count: number
  students: ClassAttendanceStudent[]
}

// Analytics types
export interface AttendanceDailyAnalytics {
  date: string
  total_students: number
  attendance_percentage: number
  status_distribution: Record<AttendanceStatus, number>
}

export interface DailyBreakdown {
  date: string
  day: string
  total: number
  present: number
  absent: number
  late: number
  excused: number
  percentage: number
}

export interface AttendanceWeeklyAnalytics {
  period: {
    from: string
    to: string
  }
  total_records: number
  average_attendance_percentage: number
  daily_breakdown: DailyBreakdown[]
}

export interface AttendanceMonthlyAnalytics {
  period: {
    month: number
    year: number
    from: string
    to: string
  }
  working_days: number
  total_records: number
  average_attendance_percentage: number
  status_distribution: Record<AttendanceStatus, number>
}

export interface ClassWiseAttendance {
  class_id: string
  class_name: string
  total_records: number
  present: number
  absent: number
  late: number
  excused: number
  attendance_percentage: number
}

export interface ClassWiseAnalytics {
  period: {
    from: string
    to: string
  }
  classes: ClassWiseAttendance[]
}

export interface MonthlyBreakdown {
  month: string
  total: number
  present: number
  late: number
  absent: number
  excused: number
  percentage: number
}

export interface StudentAttendanceReport {
  student_id: string
  student_name: string
  roll_number: string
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
  threshold: number
  is_below_threshold: boolean
  monthly_breakdown: MonthlyBreakdown[]
}

export interface LowAttendanceStudent {
  student_id: string
  student_name: string
  roll_number: string
  class_name: string
  attendance_percentage: number
  absent_days: number
  total_days: number
  threshold: number
}

export interface LowAttendanceAnalytics {
  period: {
    from: string
    to: string
  }
  threshold: number
  count: number
  students: LowAttendanceStudent[]
}

// Filter types
export interface AttendanceFilters {
  class_id?: string
  date?: string
  date_from?: string
  date_to?: string
  status?: AttendanceStatus
  student_id?: string
  session_id?: string
  academic_year?: string
}
