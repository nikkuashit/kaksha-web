/**
 * Static page registry for the global search box. Every `href` is a real route
 * (checked against src/routes by searchPages.test.ts). Kept in the web app so
 * page search needs no API call.
 */
export type SearchRole = 'admin' | 'staff' | 'parent' | 'student' | 'driver'

export interface SearchPage {
  id: string
  title: string
  keywords: string[]
  href: string
  roles: SearchRole[]
}

const A: SearchRole[] = ['admin']
const S: SearchRole[] = ['staff']
const P: SearchRole[] = ['parent']
const ST: SearchRole[] = ['student']

export const SEARCH_PAGES: SearchPage[] = [
  // ---- admin
  { id: 'a-dashboard', title: 'Dashboard', keywords: ['home', 'overview'], href: '/admin', roles: A },
  { id: 'a-requests', title: 'Requests', keywords: ['approvals', 'tasks'], href: '/admin/requests', roles: A },
  { id: 'a-notifications', title: 'Notifications', keywords: ['alerts'], href: '/admin/notifications', roles: A },
  { id: 'a-students', title: 'Students', keywords: ['student list', 'import students', 'excel import', 'csv import', 'bulk import'], href: '/admin/students', roles: A },
  { id: 'a-admissions', title: 'Admissions', keywords: ['admit', 'new student', 'enrol', 'enroll', 'duplicate'], href: '/admin/admissions', roles: A },
  { id: 'a-attendance', title: 'Attendance', keywords: ['present', 'absent', 'roll call'], href: '/admin/attendance', roles: A },
  { id: 'a-id-cards', title: 'ID Cards', keywords: ['id card', 'identity', 'print cards'], href: '/admin/id-cards', roles: A },
  { id: 'a-grade-types', title: 'Grade Types', keywords: ['grade type', 'levels'], href: '/admin/grade-types', roles: A },
  { id: 'a-grades', title: 'Grades', keywords: ['classes', 'class', 'standard'], href: '/admin/grades', roles: A },
  { id: 'a-sections', title: 'Sections', keywords: ['section', 'class teacher', 'divisions'], href: '/admin/sections', roles: A },
  { id: 'a-room-layouts', title: 'Room Layouts', keywords: ['seating', 'rooms'], href: '/admin/room-layouts', roles: A },
  { id: 'a-exams', title: 'Exams', keywords: ['exam', 'marks', 'tests'], href: '/admin/exams', roles: A },
  { id: 'a-exam-analytics', title: 'Exam Analytics', keywords: ['results analysis', 'performance'], href: '/admin/exam-analytics', roles: A },
  { id: 'a-report-cards', title: 'Report Cards', keywords: ['report card', 'marksheet', 'result'], href: '/admin/report-cards', roles: A },
  { id: 'a-fees', title: 'Fees', keywords: ['fee', 'receipt', 'payment', 'dues', 'collect fees', 'invoice'], href: '/admin/fees', roles: A },
  { id: 'a-users', title: 'Users', keywords: ['accounts', 'logins', 'passwords', 'roles'], href: '/admin/users', roles: A },
  { id: 'a-employees', title: 'Employees', keywords: ['staff', 'teachers', 'hr'], href: '/admin/employees', roles: A },
  { id: 'a-departments', title: 'Departments', keywords: ['department'], href: '/admin/departments', roles: A },
  { id: 'a-designations', title: 'Designations', keywords: ['designation', 'job titles'], href: '/admin/designations', roles: A },
  { id: 'a-leave-policies', title: 'Leave Policies', keywords: ['leave policy', 'leave types'], href: '/admin/leave-policies', roles: A },
  { id: 'a-leave-approvals', title: 'Leave Approvals', keywords: ['leave approval', 'approve leave', 'leave requests'], href: '/admin/leave-approvals', roles: A },
  { id: 'a-leave-calendar', title: 'Leave Calendar', keywords: ['holidays', 'who is on leave'], href: '/admin/leave-calendar', roles: A },
  { id: 'a-leave-reports', title: 'Leave Reports', keywords: ['leave report', 'leave balance'], href: '/admin/leave-reports', roles: A },
  { id: 'a-timetable', title: 'Timetable', keywords: ['schedule', 'periods', 'time table'], href: '/admin/timetable', roles: A },
  { id: 'a-timetable-matrix', title: 'Teachers by period', keywords: ['teacher timetable', 'free period', 'clash', 'who is free'], href: '/admin/timetable/matrix', roles: A },
  { id: 'a-locate', title: 'Where is a student?', keywords: ['locate', 'find student', 'gate', 'whereabouts', 'where now'], href: '/admin/timetable/locate', roles: A },
  { id: 'a-substitutions', title: 'Substitutions', keywords: ['substitute teacher', 'cover'], href: '/admin/timetable/substitutions', roles: A },
  { id: 'a-geofence', title: 'Geofence', keywords: ['location', 'gps'], href: '/admin/geofence', roles: A },
  { id: 'a-vehicles', title: 'Vehicles', keywords: ['bus', 'transport'], href: '/admin/vehicles', roles: A },
  { id: 'a-drivers', title: 'Drivers', keywords: ['driver', 'transport'], href: '/admin/drivers', roles: A },
  { id: 'a-bus-stops', title: 'Bus Stops', keywords: ['stops', 'transport'], href: '/admin/bus-stops', roles: A },
  { id: 'a-transport-routes', title: 'Transport Routes', keywords: ['routes', 'bus route'], href: '/admin/transport-routes', roles: A },
  { id: 'a-bus-tracking', title: 'Bus Tracking', keywords: ['live location', 'track bus'], href: '/admin/bus-tracking', roles: A },
  { id: 'a-certificates', title: 'Certificates', keywords: ['certificate', 'transfer certificate', 'bonafide'], href: '/admin/certificates', roles: A },
  { id: 'a-communications', title: 'Communications', keywords: ['circular', 'announcement', 'sms', 'email', 'messages'], href: '/admin/communications', roles: A },
  { id: 'a-library', title: 'Library', keywords: ['books', 'issue book'], href: '/admin/library', roles: A },
  { id: 'a-visitors', title: 'Visitors', keywords: ['visitor', 'gate pass', 'check in'], href: '/admin/visitors', roles: A },
  { id: 'a-reports', title: 'Reports', keywords: ['analytics', 'statistics'], href: '/admin/reports', roles: A },
  { id: 'a-settings', title: 'Settings', keywords: ['school settings', 'admission number prefix', 'profile'], href: '/admin/settings', roles: A },
  // ---- staff / teacher
  { id: 's-dashboard', title: 'Dashboard', keywords: ['home'], href: '/staff', roles: S },
  { id: 's-my-attendance', title: 'My Attendance', keywords: ['check in', 'punch'], href: '/staff/my-attendance', roles: S },
  { id: 's-classes', title: 'My Classes', keywords: ['classes', 'students', 'class list'], href: '/staff/classes', roles: S },
  { id: 's-requests', title: 'Requests', keywords: ['approvals'], href: '/staff/requests', roles: S },
  { id: 's-attendance', title: 'Mark Attendance', keywords: ['attendance', 'present', 'absent'], href: '/staff/attendance', roles: S },
  { id: 's-attendance-analytics', title: 'Attendance Analytics', keywords: ['attendance report'], href: '/staff/attendance-analytics', roles: S },
  { id: 's-grades', title: 'Grades', keywords: ['marks', 'exam', 'enter marks'], href: '/staff/grades', roles: S },
  { id: 's-grades-analytics', title: 'Grades Analytics', keywords: ['performance'], href: '/staff/grades-analytics', roles: S },
  { id: 's-assignments', title: 'Assignments', keywords: ['homework'], href: '/staff/assignments', roles: S },
  { id: 's-timetable', title: 'Timetable', keywords: ['schedule', 'periods'], href: '/staff/timetable', roles: S },
  { id: 's-leave', title: 'Leave', keywords: ['apply leave', 'leave balance'], href: '/staff/leave', roles: S },
  { id: 's-notifications', title: 'Notifications', keywords: ['alerts'], href: '/staff/notifications', roles: S },
  { id: 's-profile', title: 'Profile', keywords: ['my profile', 'password'], href: '/staff/profile', roles: S },
  // ---- parent
  { id: 'p-dashboard', title: 'Dashboard', keywords: ['home'], href: '/parent', roles: P },
  { id: 'p-children', title: 'My Children', keywords: ['child', 'students', 'kids'], href: '/parent/children', roles: P },
  { id: 'p-attendance', title: 'Attendance', keywords: ['present', 'absent'], href: '/parent/attendance', roles: P },
  { id: 'p-results', title: 'Results', keywords: ['grades', 'marks', 'report card'], href: '/parent/results', roles: P },
  { id: 'p-bus', title: 'Bus Tracking', keywords: ['bus', 'transport', 'live location'], href: '/parent/bus-tracking', roles: P },
  { id: 'p-requests', title: 'Requests', keywords: ['leave', 'application'], href: '/parent/requests', roles: P },
  { id: 'p-notifications', title: 'Notifications', keywords: ['alerts', 'circulars'], href: '/parent/notifications', roles: P },
  // ---- student
  { id: 'st-home', title: 'Home', keywords: ['dashboard'], href: '/student', roles: ST },
  { id: 'st-achievements', title: 'Achievements', keywords: ['badges'], href: '/student/achievements', roles: ST },
  { id: 'st-assignments', title: 'Assignments', keywords: ['homework'], href: '/student/assignments', roles: ST },
  { id: 'st-attendance', title: 'Attendance', keywords: ['present', 'absent'], href: '/student/attendance', roles: ST },
  { id: 'st-grades', title: 'Grades', keywords: ['marks', 'results'], href: '/student/grades', roles: ST },
  { id: 'st-library', title: 'Library', keywords: ['books'], href: '/student/library', roles: ST },
  { id: 'st-profile', title: 'Profile', keywords: ['my profile'], href: '/student/profile', roles: ST },
  { id: 'st-timetable', title: 'Timetable', keywords: ['schedule'], href: '/student/timetable', roles: ST },
]

/** Maps the auth role to the registry role (super_admin browses as admin). */
export function searchRoleFor(role: string | undefined | null): SearchRole | null {
  switch (role) {
    case 'school_admin':
    case 'super_admin':
      return 'admin'
    case 'school_staff':
      return 'staff'
    // specialist office roles have no page registry of their own: no global search suggestions
    case 'counsellor':
    case 'clerk':
    case 'accountant':
    case 'nurse':
      return null
    case 'parent':
      return 'parent'
    case 'student':
      return 'student'
    case 'driver':
      return 'driver'
    default:
      return null
  }
}

const MAX_PAGE_RESULTS = 5

function score(page: SearchPage, q: string): number {
  const title = page.title.toLowerCase()
  if (title === q) {return 0}
  if (title.startsWith(q)) {return 1}
  if (title.includes(q)) {return 2}
  if (page.keywords.some((k) => k.startsWith(q))) {return 3}
  if (page.keywords.some((k) => k.includes(q))) {return 4}
  return -1
}

export function searchPages(query: string, role: SearchRole | null, limit = MAX_PAGE_RESULTS): SearchPage[] {
  const q = query.trim().toLowerCase()
  if (!role || q.length < 2) {return []}
  return SEARCH_PAGES.filter((p) => p.roles.includes(role))
    .map((p) => ({ p, s: score(p, q) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.p.title.localeCompare(b.p.title))
    .slice(0, limit)
    .map((x) => x.p)
}

/** Set to true once src/routes/admin/students.$studentId.tsx exists. */
export const ADMIN_STUDENT_DETAIL_ROUTE = true

/** Where to open an API person result (the API's own `url` is the fallback). */
export function resultHref(result: { type: string; id: string; url: string | null }, role: SearchRole | null) {
  if (result.type === 'student' && role === 'admin' && ADMIN_STUDENT_DETAIL_ROUTE) {
    return `/admin/students/${result.id}`
  }
  return result.url
}
