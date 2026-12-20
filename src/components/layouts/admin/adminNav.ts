/**
 * Admin navigation: primary sections (sidebar) with sub-navigation items
 * (tabs, see SectionTabs). Route paths are unchanged; only navigation moves.
 *
 * Every static admin route belongs to exactly one item, either through the
 * item's `href` or through `match` prefixes. Detail routes
 * (/admin/students/<id>, sections_.$sectionId, requests.$requestId,
 * certificates/request.$requestId) resolve to their parent tab by prefix.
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
  CalendarOff,
  CalendarRange,
  ClipboardList,
  UserPlus,
  Bus,
  MapPin,
  Route,
  CircleDot,
  UserCheck,
  ClipboardCheck,
  BookOpen,
  Library,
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
  BarChart3,
  LineChart,
  Megaphone,
  Mail,
  MessageSquare,
  Smartphone,
  PenSquare,
  Inbox,
  Home,
  Clock,
  Repeat,
  DoorOpen,
  Navigation,
  BookCopy,
  Receipt,
  PieChart,
  FileBadge,
  Cog,
  Landmark,
  Layers3,
  FileDown,
  HeartHandshake,
  Stethoscope,
  Upload,
  BellRing,
  PhoneCall,
  UserRound,
  LifeBuoy,
  type LucideIcon,
} from 'lucide-react'
import { resolveActiveNav, type ActiveNav, type NavItem, type NavSection } from '../navTypes'

export type AdminNavItem = NavItem
export type AdminSection = NavSection

export const ADMIN_ROOT = '/admin'

const item = (
  id: string,
  fallback: string,
  href: string,
  icon?: LucideIcon,
  extra: Partial<NavItem> = {}
): NavItem => ({ id, label: `adminNav.item.${id}`, fallback, href, icon, ...extra })

const section = (
  id: string,
  fallback: string,
  icon: LucideIcon,
  items: NavItem[]
): NavSection => ({
  id,
  label: `adminNav.section.${id}`,
  fallback,
  icon,
  href: items[0].href,
  items,
})

export function buildAdminSections(isSuperAdmin: boolean): AdminSection[] {
  const sections: AdminSection[] = [
    section('dashboard', 'Dashboard', LayoutDashboard, [
      item('overview', 'Overview', '/admin', Home),
      item('requests', 'Requests', '/admin/requests', Inbox),
      item('notifications', 'Notifications', '/admin/notifications', Bell),
      item('reports', 'Reports', '/admin/reports', BarChart3, {
        match: ['/admin/reports/attendance', '/admin/reports/students'],
      }),
      item('analytics', 'Analytics', '/admin/reports/dashboard', LineChart),
      item('custom-lists', 'Custom lists', '/admin/reports/custom-lists', ClipboardList),
      item('report-queue', 'Report queue', '/admin/reports/queue', FileDown),
      item('banners', 'Notice banners', '/admin/reports/banners', Megaphone),
    ]),
    section('students', 'Students', GraduationCap, [
      item('students', 'Students', '/admin/students', GraduationCap),
      item('admissions', 'Admissions', '/admin/admissions', UserPlus),
      item('attendance', 'Attendance', '/admin/attendance', ClipboardCheck),
      item('absentees', 'Absentees', '/admin/reports/absentees', UserX),
      item('chronic-absence', 'Chronic absence', '/admin/reports/chronic-absence', AlertTriangle),
      item('absence-report', 'Absence report', '/admin/reports/absence', UserX),
      item('id-cards', 'ID cards', '/admin/id-cards', IdCard),
      // certificates/{index,issued,requests,templates,request.$id} have their own sub-navigation
      item('certificates', 'Certificates', '/admin/certificates', FileBadge),
    ]),
    section('wellbeing', 'Wellbeing', HeartHandshake, [
      item('behaviour', 'Behaviour log', '/admin/behaviour', HeartHandshake),
      item('nurse', 'Nurse desk', '/admin/nurse', Stethoscope),
      // follow-up calls to parents (from the alerts hub); office roles reach it too
      item('call-tasks', 'Call tasks', '/admin/call-tasks', PhoneCall),
      // gate and office: where a student should be right now
      item('timetable-locate', 'Where is a student?', '/admin/timetable/locate', MapPin),
    ]),
    section('classes', 'Classes', School, [
      item('grades', 'Grades', '/admin/grades', Grid3X3),
      item('sections', 'Sections', '/admin/sections', Layers),
      item('grade-types', 'Grade types', '/admin/grade-types', Shapes),
      item('room-layouts', 'Room layouts', '/admin/room-layouts', LayoutGrid),
      item('timetable', 'Timetable', '/admin/timetable', Clock),
      item('substitutions', 'Substitutions', '/admin/timetable/substitutions', Repeat),
      item('section-timetable', 'Section timetable', '/admin/timetable/section-timetable', CalendarRange),
      // Students is full (8 tabs); leave requests are routed by section to the class teacher, so Classes fits
      item('student-leave', 'Student leave', '/admin/student-leave', CalendarOff),
    ]),
    section('assessment', 'Assessment', Award, [
      item('exams', 'Exams', '/admin/exams', BookOpen),
      item('exam-analytics', 'Exam analytics', '/admin/exam-analytics', LineChart),
      item('report-cards', 'Report cards', '/admin/report-cards', FileText),
      item('academic-reports', 'Academic reports', '/admin/reports/academics', PieChart),
    ]),
    section('finance', 'Finance', Wallet, [
      item('fees', 'Fees', '/admin/fees', Receipt),
      item('fee-reports', 'Fee reports', '/admin/reports/fees', BarChart3),
      item('scholarships', 'Scholarships & RTE', '/admin/scholarships', GraduationCap),
      item('fee-heads', 'Fee heads', '/admin/fee-heads', Layers),
      item('receipt-settings', 'Receipt format', '/admin/receipt-settings', FileText),
    ]),
    section('people', 'People', Users, [
      item('users', 'Users', '/admin/users', Users),
      item('employees', 'Employees', '/admin/employees', UserCog),
      item('departments', 'Departments', '/admin/departments', Building),
      item('designations', 'Designations', '/admin/designations', Briefcase),
      item('leave-policies', 'Leave policies', '/admin/leave-policies', ClipboardList),
      item('leave-approvals', 'Leave approvals', '/admin/leave-approvals', CalendarCheck),
      item('leave-calendar', 'Leave calendar', '/admin/leave-calendar', CalendarDays),
      item('leave-reports', 'Leave reports', '/admin/leave-reports', BarChart3),
    ]),
    section('communication', 'Communication', Megaphone, [
      item('comm-overview', 'Overview', '/admin/communications', Home),
      item('announcements', 'Announcements', '/admin/communications/announcements', Megaphone),
      item('circulars', 'Circulars', '/admin/communications/circulars', FileText),
      item('messages', 'Messages', '/admin/communications/messages', MessageSquare),
      item('compose', 'Compose', '/admin/communications/compose', PenSquare),
      item('sms', 'SMS', '/admin/communications/sms', Smartphone),
      item('email', 'Email', '/admin/communications/email', Mail),
      item('alerts-hub', 'Alerts & reminders', '/admin/notifications/hub', BellRing),
    ]),
    section('transport', 'Transport', Bus, [
      item('vehicles', 'Vehicles', '/admin/vehicles', Bus),
      item('drivers', 'Drivers', '/admin/drivers', UserCheck),
      item('routes', 'Routes', '/admin/transport-routes', Route),
      item('bus-stops', 'Bus stops', '/admin/bus-stops', CircleDot),
      item('geofence', 'Geofence', '/admin/geofence', MapPin),
      item('bus-tracking', 'Bus tracking', '/admin/bus-tracking', Navigation),
    ]),
    section('campus', 'Campus', Landmark, [
      item('library', 'Library', '/admin/library', Library),
      item('library-books', 'Books', '/admin/library/books', BookCopy),
      item('library-issues', 'Issues', '/admin/library/issues', ScrollText),
      item('library-reports', 'Library reports', '/admin/library/reports', BarChart3),
      item('houses', 'Houses & sports', '/admin/houses', Award),
      item('visitors', 'Visitors', '/admin/visitors', DoorOpen),
      item('visitor-check-in', 'Visitor check-in', '/admin/visitors/check-in', UserCheck),
    ]),
    section('system', 'System', Cog, [
      item('settings', 'Settings', '/admin/settings', Settings),
      item('profile', 'My profile', '/admin/profile', UserRound),
      item('support', 'Help & support', '/admin/support', LifeBuoy),
      item('help', 'Help articles', '/admin/help', BookOpen),
      item('onboarding', 'Setup & data import', '/admin/onboarding', Upload),
      item('audit-log', 'Audit log', '/admin/audit-log', ScrollText),
      item('organizations', 'Organizations', '/admin/organizations', Building2, {
        superAdminOnly: true,
      }),
      item('groups', 'School groups', '/admin/groups', Layers3, { superAdminOnly: true }),
    ]),
  ]

  return sections
    .map((s) => ({ ...s, items: s.items.filter((i) => isSuperAdmin || !i.superAdminOnly) }))
    .filter((s) => s.items.length > 0)
}

export function resolveAdminNav(sections: AdminSection[], pathname: string): ActiveNav | null {
  return resolveActiveNav(sections, pathname, ADMIN_ROOT)
}
