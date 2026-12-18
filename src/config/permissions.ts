/**
 * Permission Configuration
 * Defines role-based access control matrix for the application
 */

import type {
  UserRole,
  AppModule,
  PermissionAction,
  Permission,
} from '../types/auth.types'

// Full permission for a module (all actions)
const fullAccess = (module: AppModule): Permission => ({
  module,
  actions: ['view', 'create', 'edit', 'delete', 'manage'],
})

// Read-only permission for a module
const viewOnly = (module: AppModule): Permission => ({
  module,
  actions: ['view'],
})

// View and edit permission for a module
const viewEdit = (module: AppModule): Permission => ({
  module,
  actions: ['view', 'edit'],
})

// View, create, and edit permission for a module
const viewCreateEdit = (module: AppModule): Permission => ({
  module,
  actions: ['view', 'create', 'edit'],
})

/**
 * Role-based permission matrix
 * Defines what each role can access and do
 */
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  // Company team: no school modules at all. Their screens are checked by the API's capabilities, not these.
  platform_staff: [],

  // Super Admin - Full system access
  super_admin: [
    fullAccess('dashboard'),
    fullAccess('users'),
    fullAccess('academics'),
    fullAccess('classes'),
    fullAccess('students'),
    fullAccess('attendance'),
    fullAccess('grades'),
    fullAccess('fees'),
    fullAccess('content'),
    fullAccess('events'),
    fullAccess('news'),
    fullAccess('gallery'),
    fullAccess('settings'),
    fullAccess('reports'),
    fullAccess('profile'),
    // HR/Leave Management
    fullAccess('employees'),
    fullAccess('departments'),
    fullAccess('designations'),
    fullAccess('leave-types'),
    fullAccess('leave-policies'),
    fullAccess('leave-approvals'),
  ],

  // Group admin - acts like a school admin inside the school they open (the API
  // limits viewers to read-only; AuthContext.readOnly strips write actions in the UI).
  group_admin: [
    fullAccess('dashboard'),
    fullAccess('users'),
    fullAccess('academics'),
    fullAccess('classes'),
    fullAccess('students'),
    fullAccess('attendance'),
    fullAccess('grades'),
    fullAccess('fees'),
    fullAccess('content'),
    fullAccess('events'),
    fullAccess('news'),
    fullAccess('gallery'),
    viewEdit('settings'),
    fullAccess('reports'),
    viewEdit('profile'),
    fullAccess('employees'),
    fullAccess('departments'),
    fullAccess('designations'),
    fullAccess('leave-types'),
    fullAccess('leave-policies'),
    fullAccess('leave-approvals'),
  ],

  // School Admin - Manage school operations
  school_admin: [
    fullAccess('dashboard'),
    fullAccess('users'),
    fullAccess('academics'),
    fullAccess('classes'),
    fullAccess('students'),
    fullAccess('attendance'),
    fullAccess('grades'),
    fullAccess('fees'),
    fullAccess('content'),
    fullAccess('events'),
    fullAccess('news'),
    fullAccess('gallery'),
    viewEdit('settings'),
    fullAccess('reports'),
    viewEdit('profile'),
    // HR/Leave Management
    fullAccess('employees'),
    fullAccess('departments'),
    fullAccess('designations'),
    fullAccess('leave-types'),
    fullAccess('leave-policies'),
    fullAccess('leave-approvals'),
  ],

  // School Staff (Teachers) - Academic operations
  school_staff: [
    viewOnly('dashboard'),
    viewOnly('classes'),
    viewOnly('students'),
    viewCreateEdit('attendance'),
    viewCreateEdit('grades'),
    viewCreateEdit('assignments'),
    viewOnly('events'),
    viewOnly('news'),
    viewOnly('timetable'),
    viewEdit('profile'),
    // Leave Management (apply for leave)
    viewCreateEdit('leave-approvals'),
  ],

  // Specialist office roles. They use the admin shell, but only the pages in
  // components/layouts/admin/adminRoleNav.ts (the API enforces the same limits).
  counsellor: [
    viewOnly('dashboard'),
    viewOnly('students'),
    viewEdit('profile'),
  ],
  clerk: [
    viewOnly('dashboard'),
    viewCreateEdit('students'),
    viewEdit('profile'),
  ],
  accountant: [
    viewOnly('dashboard'),
    fullAccess('fees'),
    viewEdit('profile'),
  ],
  nurse: [
    viewOnly('dashboard'),
    viewEdit('profile'),
  ],

  // Parent - View child's information
  parent: [
    viewOnly('dashboard'),
    viewOnly('children'),
    viewOnly('attendance'),
    viewOnly('grades'),
    viewOnly('fees'),
    viewOnly('events'),
    viewOnly('news'),
    viewOnly('timetable'),
    viewEdit('profile'),
  ],

  // Student - View own information
  student: [
    viewOnly('dashboard'),
    viewOnly('attendance'),
    viewOnly('grades'),
    viewOnly('fees'),
    viewOnly('assignments'),
    viewOnly('timetable'),
    viewOnly('events'),
    viewOnly('news'),
    viewEdit('profile'),
  ],
}

/**
 * Dashboard paths for each role
 * Determines where to redirect after login
 */
export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  super_admin: '/platform',   // the owner lands in the company console; the school console is one click away
  group_admin: '/group',
  platform_staff: '/platform',
  school_admin: '/admin',
  school_staff: '/staff',
  counsellor: '/admin/behaviour',
  clerk: '/admin/students',
  accountant: '/admin/fees',
  nurse: '/admin/nurse',
  parent: '/parent',
  student: '/student',
}

/**
 * Role display names
 */
export const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  super_admin: 'Super Administrator',
  group_admin: 'School Group Admin',
  platform_staff: 'Company team',
  school_admin: 'School Administrator',
  school_staff: 'Staff / Teacher',
  counsellor: 'Counsellor',
  clerk: 'Office Clerk',
  accountant: 'Accountant',
  nurse: 'School Nurse',
  parent: 'Parent / Guardian',
  student: 'Student',
}

/**
 * Available roles for user creation (excludes super_admin)
 */
export const CREATABLE_ROLES: UserRole[] = [
  'school_admin',
  'school_staff',
  'counsellor',
  'clerk',
  'accountant',
  'nurse',
  'parent',
  'student',
]

/**
 * Roles shown in the users management filter (excludes student)
 * Students are managed separately via /admin/students
 */
export const USER_MANAGEMENT_ROLES: UserRole[] = [
  'school_admin',
  'school_staff',
  'counsellor',
  'clerk',
  'accountant',
  'nurse',
  'parent',
]

/**
 * Check if a role has permission for a specific action on a module
 */
export function hasRolePermission(
  role: UserRole,
  module: AppModule,
  action: PermissionAction
): boolean {
  const permissions = ROLE_PERMISSIONS[role]
  if (!permissions) {return false}

  const modulePermission = permissions.find((p) => p.module === module)
  if (!modulePermission) {return false}

  return modulePermission.actions.includes(action)
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] || []
}

/**
 * Get dashboard path for a role
 */
export function getDashboardPathForRole(role: UserRole): string {
  return ROLE_DASHBOARD_PATHS[role] || '/'
}

/**
 * Navigation menu items for each role
 */
export interface NavMenuItem {
  label: string
  path: string
  icon?: string
  module: AppModule
  children?: NavMenuItem[]
}

export const ROLE_NAV_MENUS: Record<UserRole, NavMenuItem[]> = {
  platform_staff: [],

  group_admin: [
    { label: 'Group overview', path: '/group', icon: 'Building2', module: 'dashboard' },
  ],

  super_admin: [
    { label: 'Dashboard', path: '/admin', icon: 'LayoutDashboard', module: 'dashboard' },
    { label: 'Users', path: '/admin/users', icon: 'Users', module: 'users' },
    {
      label: 'Academics',
      path: '/admin/academics',
      icon: 'GraduationCap',
      module: 'academics',
      children: [
        { label: 'Classes', path: '/admin/academics/classes', module: 'classes' },
        { label: 'Students', path: '/admin/academics/students', module: 'students' },
        { label: 'Attendance', path: '/admin/academics/attendance', module: 'attendance' },
        { label: 'Grades', path: '/admin/academics/grades', module: 'grades' },
      ],
    },
    { label: 'Content', path: '/admin/content', icon: 'FileText', module: 'content' },
    { label: 'Events', path: '/admin/events', icon: 'Calendar', module: 'events' },
    { label: 'News', path: '/admin/news', icon: 'Newspaper', module: 'news' },
    { label: 'Gallery', path: '/admin/gallery', icon: 'Image', module: 'gallery' },
    { label: 'Reports', path: '/admin/reports', icon: 'BarChart', module: 'reports' },
    { label: 'Settings', path: '/admin/settings', icon: 'Settings', module: 'settings' },
  ],

  school_admin: [
    { label: 'Dashboard', path: '/admin', icon: 'LayoutDashboard', module: 'dashboard' },
    { label: 'Users', path: '/admin/users', icon: 'Users', module: 'users' },
    {
      label: 'Academics',
      path: '/admin/academics',
      icon: 'GraduationCap',
      module: 'academics',
      children: [
        { label: 'Classes', path: '/admin/academics/classes', module: 'classes' },
        { label: 'Students', path: '/admin/academics/students', module: 'students' },
        { label: 'Attendance', path: '/admin/academics/attendance', module: 'attendance' },
        { label: 'Grades', path: '/admin/academics/grades', module: 'grades' },
      ],
    },
    { label: 'Content', path: '/admin/content', icon: 'FileText', module: 'content' },
    { label: 'Events', path: '/admin/events', icon: 'Calendar', module: 'events' },
    { label: 'News', path: '/admin/news', icon: 'Newspaper', module: 'news' },
    { label: 'Gallery', path: '/admin/gallery', icon: 'Image', module: 'gallery' },
    { label: 'Reports', path: '/admin/reports', icon: 'BarChart', module: 'reports' },
    { label: 'Settings', path: '/admin/settings', icon: 'Settings', module: 'settings' },
  ],

  school_staff: [
    { label: 'Dashboard', path: '/staff', icon: 'LayoutDashboard', module: 'dashboard' },
    // Keep in sync with the menu in components/layouts/StaffLayout.tsx
    { label: 'My Attendance', path: '/staff/my-attendance', icon: 'ClipboardCheck', module: 'attendance' },
    { label: 'My Classes', path: '/staff/classes', icon: 'School', module: 'classes' },
    { label: 'Requests', path: '/staff/requests', icon: 'FileText', module: 'dashboard' },
    { label: 'Student Attendance', path: '/staff/attendance', icon: 'Calendar', module: 'attendance' },
    { label: 'Attendance Analytics', path: '/staff/attendance-analytics', icon: 'TrendingUp', module: 'attendance' },
    { label: 'Grades', path: '/staff/grades', icon: 'FileSpreadsheet', module: 'grades' },
    { label: 'Grades Analytics', path: '/staff/grades-analytics', icon: 'BarChart3', module: 'grades' },
    { label: 'Assignments', path: '/staff/assignments', icon: 'BookOpen', module: 'assignments' },
    { label: 'Timetable', path: '/staff/timetable', icon: 'CalendarDays', module: 'timetable' },
    { label: 'Leave Management', path: '/staff/leave', icon: 'CalendarDays', module: 'leave-approvals' },
    { label: 'Notifications', path: '/staff/notifications', icon: 'Bell', module: 'dashboard' },
    { label: 'Profile', path: '/staff/profile', icon: 'User', module: 'profile' },
  ],

  counsellor: [
    { label: 'Behaviour log', path: '/admin/behaviour', icon: 'HeartHandshake', module: 'students' },
    { label: 'Students', path: '/admin/students', icon: 'GraduationCap', module: 'students' },
  ],
  clerk: [
    { label: 'Students', path: '/admin/students', icon: 'GraduationCap', module: 'students' },
    { label: 'Admissions', path: '/admin/admissions', icon: 'UserPlus', module: 'students' },
    { label: 'Certificates', path: '/admin/certificates', icon: 'FileBadge', module: 'students' },
  ],
  accountant: [
    { label: 'Fees', path: '/admin/fees', icon: 'Receipt', module: 'fees' },
  ],
  nurse: [
    { label: 'Nurse desk', path: '/admin/nurse', icon: 'Stethoscope', module: 'dashboard' },
  ],

  parent: [
    { label: 'Dashboard', path: '/parent', icon: 'LayoutDashboard', module: 'dashboard' },
    { label: 'My Children', path: '/parent/children', icon: 'Users', module: 'children' },
    { label: 'Attendance', path: '/parent/attendance', icon: 'ClipboardCheck', module: 'attendance' },
    { label: 'Grades', path: '/parent/grades', icon: 'FileSpreadsheet', module: 'grades' },
    { label: 'Fees', path: '/parent/fees', icon: 'CreditCard', module: 'fees' },
    { label: 'Events', path: '/parent/events', icon: 'Calendar', module: 'events' },
    { label: 'Profile', path: '/parent/profile', icon: 'User', module: 'profile' },
  ],

  student: [
    { label: 'Dashboard', path: '/student', icon: 'LayoutDashboard', module: 'dashboard' },
    { label: 'Timetable', path: '/student/timetable', icon: 'Calendar', module: 'timetable' },
    { label: 'Attendance', path: '/student/attendance', icon: 'ClipboardCheck', module: 'attendance' },
    { label: 'Grades', path: '/student/grades', icon: 'FileSpreadsheet', module: 'grades' },
    { label: 'Assignments', path: '/student/assignments', icon: 'BookOpen', module: 'assignments' },
    { label: 'Events', path: '/student/events', icon: 'Calendar', module: 'events' },
    { label: 'Profile', path: '/student/profile', icon: 'User', module: 'profile' },
  ],
}

/**
 * Get navigation menu for a role
 */
export function getNavMenuForRole(role: UserRole): NavMenuItem[] {
  return ROLE_NAV_MENUS[role] || []
}
