/**
 * Admin navigation structure.
 * Every href that existed before the sidebar redesign is still reachable.
 */

import {
  LayoutDashboard,
  Settings,
  Users,
  GraduationCap,
  Bell,
  Layers,
  FileText,
  Building,
  Building2,
  Briefcase,
  UserCog,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  UserPlus,
  ListTodo,
  Cog,
  Bus,
  MapPin,
  Route,
  CircleDot,
  UserCheck,
  ClipboardCheck,
  BookOpen,
  Wallet,
  Grid3X3,
  LayoutGrid,
  IdCard,
  Shapes,
  School,
  Award,
  ScrollText,
  UserX,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react'

export interface AdminNavItem {
  id: string
  label: string
  icon: LucideIcon
  href: string
}

export interface AdminNavGroup {
  id: string
  label: string
  icon: LucideIcon
  items: AdminNavItem[]
}

export type AdminNavEntry = AdminNavItem | AdminNavGroup

export function isNavGroup(entry: AdminNavEntry): entry is AdminNavGroup {
  return 'items' in entry
}

export function buildAdminNavigation(isSuperAdmin: boolean): AdminNavEntry[] {
  return [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: ListTodo,
      items: [
        { id: 'requests', label: 'Requests', icon: FileText, href: '/admin/requests' },
        { id: 'notifications', label: 'Notifications', icon: Bell, href: '/admin/notifications' },
      ],
    },
    {
      id: 'students',
      label: 'Students',
      icon: GraduationCap,
      items: [
        { id: 'students', label: 'Students', icon: GraduationCap, href: '/admin/students' },
        { id: 'admissions', label: 'Admissions', icon: UserPlus, href: '/admin/admissions' },
        { id: 'attendance', label: 'Attendance', icon: ClipboardCheck, href: '/admin/attendance' },
        { id: 'absentees', label: 'Absentees', icon: UserX, href: '/admin/reports/absentees' },
        { id: 'chronic-absence', label: 'Chronic Absence', icon: AlertTriangle, href: '/admin/reports/chronic-absence' },
        { id: 'id-cards', label: 'ID Cards', icon: IdCard, href: '/admin/id-cards' },
      ],
    },
    {
      id: 'classes',
      label: 'Classes',
      icon: School,
      items: [
        { id: 'grade-types', label: 'Grade Types', icon: Shapes, href: '/admin/grade-types' },
        { id: 'grades', label: 'Grades', icon: Grid3X3, href: '/admin/grades' },
        { id: 'sections', label: 'Sections', icon: Layers, href: '/admin/sections' },
        { id: 'room-layouts', label: 'Room Layouts', icon: LayoutGrid, href: '/admin/room-layouts' },
      ],
    },
    {
      id: 'assessment',
      label: 'Assessment',
      icon: Award,
      items: [
        { id: 'exams', label: 'Exams', icon: BookOpen, href: '/admin/exams' },
        { id: 'report-cards', label: 'Report Cards', icon: FileText, href: '/admin/report-cards' },
      ],
    },
    {
      id: 'finance',
      label: 'Finance',
      icon: Wallet,
      items: [{ id: 'fees', label: 'Fees', icon: Wallet, href: '/admin/fees' }],
    },
    {
      id: 'people',
      label: 'People',
      icon: Users,
      items: [
        { id: 'users', label: 'Users', icon: Users, href: '/admin/users' },
        { id: 'audit-log', label: 'Audit Log', icon: ScrollText, href: '/admin/audit-log' },
        { id: 'employees', label: 'Employees', icon: UserCog, href: '/admin/employees' },
        { id: 'departments', label: 'Departments', icon: Building, href: '/admin/departments' },
        { id: 'designations', label: 'Designations', icon: Briefcase, href: '/admin/designations' },
      ],
    },
    {
      id: 'leave',
      label: 'Leave',
      icon: CalendarDays,
      items: [
        { id: 'leave-policies', label: 'Leave Policies', icon: ClipboardList, href: '/admin/leave-policies' },
        { id: 'leave-approvals', label: 'Leave Approvals', icon: CalendarCheck, href: '/admin/leave-approvals' },
      ],
    },
    {
      id: 'transport',
      label: 'Transport',
      icon: Bus,
      items: [
        { id: 'geofence', label: 'Geofence', icon: MapPin, href: '/admin/geofence' },
        { id: 'vehicles', label: 'Vehicles', icon: Bus, href: '/admin/vehicles' },
        { id: 'drivers', label: 'Drivers', icon: UserCheck, href: '/admin/drivers' },
        { id: 'bus-stops', label: 'Bus Stops', icon: CircleDot, href: '/admin/bus-stops' },
        { id: 'routes', label: 'Routes', icon: Route, href: '/admin/transport-routes' },
      ],
    },
    {
      id: 'system',
      label: 'System',
      icon: Cog,
      items: [
        { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings' },
        ...(isSuperAdmin
          ? [{ id: 'organizations', label: 'Organizations', icon: Building2, href: '/admin/organizations' }]
          : []),
      ],
    },
  ]
}

export function isNavHrefActive(pathname: string, href: string): boolean {
  if (href === '/admin') {
    return pathname === '/admin' || pathname === '/admin/'
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}
