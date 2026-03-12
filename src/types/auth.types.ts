/**
 * Auth Types for RBAC System
 * Defines user roles, permissions, and authentication state
 */

// Core user roles for the school application
export type UserRole =
  | 'super_admin'    // System administrator with full access
  | 'school_admin'   // School administrator managing the institution
  | 'school_staff'   // Teachers and school staff
  | 'parent'         // Parent/Guardian of students
  | 'student'        // Student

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
  assigned_classes?: ClassInfo[]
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
  current_class?: ClassInfo
  section?: string
  admission_date?: string
  date_of_birth?: string
  parent_id?: string
}

// Basic class info
export interface ClassInfo {
  id: string
  name: string
  section?: string
  academic_year?: string
}

// Basic student info (for parent's children list)
export interface StudentBasicInfo {
  id: string
  name: string
  admission_no: string
  current_class?: ClassInfo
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
  clearError: () => void

  // Permission helpers
  hasPermission: (module: AppModule, action: PermissionAction) => boolean
  hasRole: (roles: UserRole | UserRole[]) => boolean
  hasAnyRole: (roles: UserRole[]) => boolean

  // Navigation helpers
  getDashboardPath: () => string
  getToken: () => string | null
}

// User creation/update payloads
export interface CreateUserPayload {
  email: string
  username: string
  password: string
  first_name: string
  last_name: string
  role: UserRole
  is_active?: boolean
  phone?: string
  // Role-specific data
  staff_data?: Partial<StaffProfile>
  parent_data?: Partial<ParentProfile>
  student_data?: Partial<StudentProfile>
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

export interface UserDetailResponse extends User {}

// Role definition from backend
export interface RoleDefinition {
  id: string
  name: string
  display_name: string
  description?: string
  permissions: Permission[]
}
