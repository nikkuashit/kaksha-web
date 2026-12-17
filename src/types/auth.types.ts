/**
 * Auth Types for RBAC System
 * Defines user roles, permissions, and authentication state
 */

// Core user roles for the school application
export type UserRole =
  | 'super_admin'    // System administrator with full access
  | 'group_admin'    // School-group (chain) owner/viewer; school-less, opens schools via X-Org-Slug
  | 'platform_staff' // Kaksha company team (sales, accounts, support, analyst): no school, only /platform
  | 'school_admin'   // School administrator managing the institution
  | 'school_staff'   // Teachers and school staff
  | 'counsellor'     // Behaviour and counselling log, read-only student directory
  | 'clerk'          // Admissions, student records, certificates
  | 'accountant'     // Fees and payments
  | 'nurse'          // Health records, immunisations, sick bay
  | 'parent'         // Parent/Guardian of students
  | 'student'        // Student

/** A school group (chain) the user belongs to, and their role in it. */
export interface GroupMembership {
  group_id: string | number
  group_name: string
  role: 'owner' | 'viewer'
}

// Modules available in the application
export type AppModule =
  | 'dashboard'
  | 'users'
  | 'academics'
  | 'classes'
  | 'students'
  | 'attendance'
  | 'grades'
  | 'fees'
  | 'content'
  | 'events'
  | 'news'
  | 'gallery'
  | 'settings'
  | 'reports'
  | 'profile'
  | 'children'      // Parent-specific: view their children
  | 'timetable'     // Student-specific: class schedule
  | 'assignments'
  // HR/Leave Management modules
  | 'employees'
  | 'departments'
  | 'designations'
  | 'leave-types'
  | 'leave-policies'
  | 'leave-approvals'

// Actions that can be performed on modules
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'manage'

// Permission for a specific module
export interface Permission {
  module: AppModule
  actions: PermissionAction[]
}

// User profile from backend
export interface UserProfile {
  pk: number
  email: string
  username: string
  first_name: string
  last_name: string
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  role: UserRole
  phone?: string
  avatar?: string
  date_joined?: string
  last_login?: string
  /** Student record id, when the API provides it for student users */
  student_id?: string
  organization?: { slug: string; name: string } | null
  /** Only for group_admin users */
  group_memberships?: GroupMembership[]
}

// Extended user with role-specific data
export interface User extends UserProfile {
  permissions: Permission[]
  // Role-specific profile data
  staffProfile?: StaffProfile
  parentProfile?: ParentProfile
  studentProfile?: StudentProfile
}

// Staff/Teacher profile
export interface StaffProfile {
  id: string
  employee_id?: string
  department?: string
  designation?: string
  subjects?: string[]
  assigned_sections?: SectionInfo[]
  joining_date?: string
}

// Parent profile
export interface ParentProfile {
  id: string
  children: StudentBasicInfo[]
  occupation?: string
  address?: string
}

// Student profile
export interface StudentProfile {
  id: string
  admission_no: string
  roll_no?: string
  current_section?: SectionInfo
  admission_date?: string
  date_of_birth?: string
  parent_id?: string
}

// Section info (includes grade information)
export interface SectionInfo {
  id: string
  name: string
  full_name: string  // e.g., "Class 5A"
  grade_name?: string
  academic_year?: string
}

// Basic student info (for parent's children list)
export interface StudentBasicInfo {
  id: string
  name: string
  admission_no: string
  current_section?: SectionInfo
  avatar?: string
}

// Auth state for context
export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

// Login credentials
export interface LoginCredentials {
  email: string
  password: string
}

// Login response from API
export interface LoginResponse {
  access: string
  refresh: string
  user: {
    pk: number
    username: string
    email: string
    first_name: string
    last_name: string
    is_staff: boolean
    is_superuser: boolean
  }
}

// Auth context type
export interface AuthContextType {
  // State
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // Actions
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  validateSession: () => Promise<boolean>  // Validates token with API (for admin routes)
  clearError: () => void

  // Permission helpers
  hasPermission: (module: AppModule, action: PermissionAction) => boolean
  hasRole: (roles: UserRole | UserRole[]) => boolean
  hasAnyRole: (roles: UserRole[]) => boolean

  // Navigation helpers
  getDashboardPath: () => string
  /** True while a group *viewer* is inside a school: every write is refused by the API. */
  readOnly: boolean
  getToken: () => string | null
}

// User creation/update payloads
export interface CreateUserPayload {
  email: string
  username?: string  // Optional when auto_generate_credentials is true
  password?: string  // Optional when auto_generate_credentials is true
  first_name: string
  last_name: string
  role: UserRole
  is_active?: boolean
  phone?: string
  // Auto-generation option
  auto_generate_credentials?: boolean
  // Role-specific data
  employee_id?: string  // For staff
  admission_no?: string  // For students
  roll_no?: string  // For students
  staff_data?: Partial<StaffProfile>
  parent_data?: Partial<ParentProfile>
  student_data?: Partial<StudentProfile>
}

// Response when creating user with auto-generated credentials
export interface CreateUserResponse {
  pk: number
  username: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
  is_active: boolean
  phone?: string
  // Generated credentials (only present when auto_generate_credentials=true)
  generated_username?: string
  generated_password?: string
  must_change_password?: boolean
}

// Bulk import types
export interface BulkImportPayload {
  file: File
  role: 'school_staff' | 'parent' | 'student'
  send_sms?: boolean
}

export interface BulkImportError {
  row: number
  field: string
  message: string
}

export interface BulkImportUser {
  username: string
  name: string
  email?: string
  phone?: string
  password: string
}

export interface BulkImportResponse {
  success: boolean
  message: string
  total_rows: number
  success_count?: number
  error_count?: number
  errors?: BulkImportError[]
  created_users?: BulkImportUser[]
}

export interface UpdateUserPayload {
  email?: string
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  phone?: string
  avatar?: File
  // Role-specific data
  staff_data?: Partial<StaffProfile>
  parent_data?: Partial<ParentProfile>
  student_data?: Partial<StudentProfile>
}

// API Response types for user management
export interface UsersListResponse {
  count: number
  next: string | null
  previous: string | null
  results: UserProfile[]
}

export type UserDetailResponse = User

// Role definition from backend
export interface RoleDefinition {
  id: string
  name: string
  display_name: string
  description?: string
  permissions: Permission[]
}
