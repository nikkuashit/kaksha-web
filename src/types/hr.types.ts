/**
 * HR Types
 *
 * TypeScript types for HR management:
 * - Departments and Designations
 * - Employee Profiles with reporting structure
 * - Leave Types, Policies, and Balances
 * - Leave Requests with approval workflow
 */

// =============================================================================
// DEPARTMENT TYPES
// =============================================================================

export type DepartmentType = 'academic' | 'non_academic' | 'administrative'

export interface Department {
  id: string
  name: string
  code: string
  department_type: DepartmentType
  description: string
  is_active: boolean
  employee_count: number
  head: {
    id: string
    name: string
    employee_code: string
  } | null
  created_at: string
  updated_at: string
}

export interface DepartmentCreatePayload {
  name: string
  code: string
  department_type: DepartmentType
  description?: string
  is_active?: boolean
}

// =============================================================================
// DESIGNATION TYPES
// =============================================================================

export type DesignationCategory = 'teaching' | 'non_teaching' | 'administrative' | 'management'

export interface Designation {
  id: string
  name: string
  code: string
  category: DesignationCategory
  level: number
  description: string
  can_approve_leave: boolean
  can_manage_department: boolean
  is_active: boolean
  employee_count: number
  created_at: string
  updated_at: string
}

export interface DesignationCreatePayload {
  name: string
  code: string
  category: DesignationCategory
  level: number
  description?: string
  can_approve_leave?: boolean
  can_manage_department?: boolean
  is_active?: boolean
}

// =============================================================================
// EMPLOYEE PROFILE TYPES
// =============================================================================

export type EmploymentStatus = 'active' | 'on_leave' | 'probation' | 'resigned' | 'terminated' | 'retired'
export type EmploymentType = 'permanent' | 'contract' | 'probation' | 'temporary'

export interface EmployeeMinimal {
  id: string
  employee_code: string
  name: string
  department_name: string
  designation_name: string
}

export interface EmployeeProfile {
  id: string
  /** accounts.UserProfile id of this employee's login; null when the login has no profile. */
  user_profile_id?: string | null
  employee_code: string
  name: string
  email: string
  department: string
  department_name: string
  designation: string
  designation_name: string
  is_department_head: boolean
  reports_to: string | null
  reports_to_name: string | null
  joining_date: string
  confirmation_date: string | null
  employment_status: EmploymentStatus
  employment_type: EmploymentType
  work_days_per_week: number
  resignation_date: string | null
  last_working_date: string | null
  exit_reason: string
  tenure_months: number
  tenure_years: number
  subordinate_count: number
  created_at: string
  updated_at: string
}

export interface EmployeeHierarchy {
  id: string
  employee_code: string
  name: string
  department: string
  department_name: string
  designation: string
  designation_name: string
  is_department_head: boolean
  reporting_chain: {
    id: string
    name: string
    designation: string | null
    can_approve_leave: boolean
  }[]
  direct_subordinates: {
    id: string
    name: string
    designation: string | null
  }[]
}

export interface OrgChartNode {
  id: string
  name: string
  designation: string | null
  department: string | null
  is_department_head: boolean
  subordinates: OrgChartNode[]
}

export interface EmployeeCreatePayload {
  user_id: number
  employee_code: string
  department?: string
  designation?: string
  is_department_head?: boolean
  reports_to?: string
  joining_date: string
  confirmation_date?: string
  employment_status?: EmploymentStatus
  employment_type?: EmploymentType
  work_days_per_week?: number
}

export interface EmployeeUpdatePayload {
  department?: string
  designation?: string
  is_department_head?: boolean
  reports_to?: string | null
  confirmation_date?: string | null
  employment_status?: EmploymentStatus
  employment_type?: EmploymentType
  work_days_per_week?: number
  resignation_date?: string | null
  last_working_date?: string | null
  exit_reason?: string
}

// =============================================================================
// LEAVE TYPE TYPES
// =============================================================================

export type ApplicableGender = 'all' | 'male' | 'female'

export interface LeaveType {
  id: string
  name: string
  code: string
  description: string
  is_paid: boolean
  requires_document: boolean
  min_days_notice: number
  max_consecutive_days: number | null
  applicable_gender: ApplicableGender
  color: string
  is_applyable: boolean // If false, this is a calendar-only leave type (e.g., Summer Break, Winter Break)
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface LeaveTypeCreatePayload {
  name: string
  code: string
  description?: string
  is_paid?: boolean
  requires_document?: boolean
  min_days_notice?: number
  max_consecutive_days?: number | null
  applicable_gender?: ApplicableGender
  color?: string
  is_applyable?: boolean // If false, this is a calendar-only leave type
  display_order?: number
  is_active?: boolean
}

// =============================================================================
// LEAVE POLICY TYPES
// =============================================================================

export type ProrationMethod = 'none' | 'monthly' | 'quarterly'
export type CarryforwardType = 'none' | 'full' | 'partial' | 'encashment'
export type AccrualType = 'yearly' | 'monthly' | 'quarterly'

export interface LeavePolicy {
  id: string
  name: string
  leave_type: string
  leave_type_name: string
  leave_type_code: string
  applicable_to_all: boolean
  applicable_designations: string[]
  applicable_designation_names: string[]
  annual_quota: number
  proration_method: ProrationMethod
  accrual_type: AccrualType
  carryforward_type: CarryforwardType
  max_carryforward_days: number | null
  carryforward_expiry_months: number | null
  allow_encashment: boolean
  min_balance_for_encashment: number | null
  max_encashment_days: number | null
  effective_from: string
  effective_to: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LeavePolicyCreatePayload {
  name: string
  leave_type: string
  applicable_to_all?: boolean
  applicable_designations?: string[]
  annual_quota: number
  proration_method?: ProrationMethod
  accrual_type?: AccrualType
  carryforward_type?: CarryforwardType
  max_carryforward_days?: number | null
  carryforward_expiry_months?: number | null
  allow_encashment?: boolean
  min_balance_for_encashment?: number | null
  max_encashment_days?: number | null
  effective_from: string
  effective_to?: string | null
  is_active?: boolean
}

// =============================================================================
// LEAVE BALANCE TYPES
// =============================================================================

export interface LeaveBalance {
  id: string
  employee: string
  employee_name: string
  employee_code: string
  leave_type: string
  leave_type_name: string
  leave_type_code: string
  leave_type_color: string
  year: number
  opening_balance: number
  annual_quota: number
  adjustment: number
  used: number
  pending: number
  encashed: number
  lapsed: number
  total_available: number
  available_balance: number
  created_at: string
  updated_at: string
}

export interface LeaveBalanceSummary {
  year: number
  balances: LeaveBalance[]
  total_available: number
  total_used: number
  total_pending: number
}

export interface LeaveBalanceAdjustmentPayload {
  employee_id: string
  leave_type_id: string
  year: number
  adjustment: number
  notes: string
}

// =============================================================================
// LEAVE REQUEST TYPES
// =============================================================================

export type LeaveRequestStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled' | 'partially_approved'
export type LeaveDurationType = 'full_day' | 'first_half' | 'second_half'

export interface LeaveApproval {
  id: string
  approver: string
  approver_name: string
  approver_designation: string | null
  sequence: number
  status: 'pending' | 'approved' | 'rejected' | 'skipped'
  comments: string
  acted_at: string | null
  created_at: string
  updated_at: string
}

export interface LeaveRequest {
  id: string
  employee: string
  employee_name: string
  employee_code: string
  leave_type: string
  leave_type_name: string
  leave_type_code: string
  leave_type_color: string
  start_date: string
  end_date: string
  start_duration_type: LeaveDurationType
  end_duration_type: LeaveDurationType
  total_days: number
  reason: string
  contact_during_leave: string
  document: string | null
  status: LeaveRequestStatus
  status_display: string
  current_approver: string | null
  current_approver_name: string | null
  submitted_at: string | null
  created_at: string
  updated_at: string
}

export interface LeaveRequestDetail extends LeaveRequest {
  approvals: LeaveApproval[]
  final_approver: string | null
  final_approver_name: string | null
  department_name: string
  designation_name: string
}

export interface LeaveRequestCreatePayload {
  leave_type: string
  start_date: string
  end_date: string
  start_duration_type?: LeaveDurationType
  end_duration_type?: LeaveDurationType
  reason: string
  contact_during_leave?: string
  document?: File
}

export interface LeaveApprovalActionPayload {
  action: 'approve' | 'reject'
  comments?: string
}

// =============================================================================
// LEAVE BALANCE AUDIT LOG TYPES
// =============================================================================

export type AuditLogAction = 'initial' | 'annual_credit' | 'carryforward' | 'used' | 'cancelled' | 'adjusted' | 'encashed' | 'lapsed'

export interface LeaveBalanceAuditLog {
  id: string
  employee_name: string
  leave_type_name: string
  action: AuditLogAction
  days_change: number
  balance_before: number
  balance_after: number
  reference: string
  notes: string
  performed_by: number | null
  performed_by_name: string | null
  created_at: string
}

// =============================================================================
// HOLIDAY TYPES
// =============================================================================

export type HolidayType = 'national' | 'religious' | 'school' | 'vacation'

export interface Holiday {
  id: string
  name: string
  date: string
  holiday_type: HolidayType
  description: string
  is_optional: boolean
  applicable_departments: string[]
  applicable_department_names: string[]
  year: number
  created_at: string
  updated_at: string
}

export interface HolidayCreatePayload {
  name: string
  date: string
  holiday_type?: HolidayType
  description?: string
  is_optional?: boolean
  applicable_departments?: string[]
}

// =============================================================================
// STAFF ATTENDANCE TYPES
// =============================================================================

export type StaffAttendanceStatus = 'checked_in' | 'checked_out' | 'absent' | 'on_leave' | 'half_day'
export type SyncStatus = 'synced' | 'pending' | 'error'

export interface StaffAttendance {
  id: string
  employee: string
  employee_name: string
  employee_code: string
  date: string
  check_in_time: string | null
  check_in_photo: string | null
  check_in_latitude: number | null
  check_in_longitude: number | null
  check_in_location: {
    latitude: number
    longitude: number
  } | null
  check_in_within_geofence: boolean
  check_out_time: string | null
  check_out_photo: string | null
  check_out_latitude: number | null
  check_out_longitude: number | null
  check_out_location: {
    latitude: number
    longitude: number
  } | null
  check_out_within_geofence: boolean
  hours_worked: number | null
  hours_worked_display: string | null
  status: StaffAttendanceStatus
  status_display: string
  sync_status: SyncStatus
  notes: string
  created_at: string
  updated_at: string
}

export interface StaffAttendanceCheckInPayload {
  photo: string // Base64 encoded
  latitude: number
  longitude: number
  within_geofence: boolean
}

export interface StaffAttendanceCheckOutPayload {
  photo: string // Base64 encoded
  latitude: number
  longitude: number
  within_geofence: boolean
}

export interface StaffAttendanceSummary {
  total_days: number
  working_days: number
  present_days: number
  absent_days: number
  on_leave_days: number
  half_days: number
  total_hours_worked: number
  avg_hours_per_day: number
  attendance_percentage: number
  start_date: string
  end_date: string
}

export interface TodayAttendanceResponse {
  has_checked_in: boolean
  has_checked_out: boolean
  date: string
  message?: string
}

// =============================================================================
// API RESPONSE TYPES
// =============================================================================

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
