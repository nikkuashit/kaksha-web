/** Guide hint copy and the path each one belongs to (per demo role). */

export interface DemoHint {
  id: string
  role: 'principal' | 'teacher' | 'parent' | 'student'
  match: (pathname: string) => boolean
  title: string
  body: string
}

const exact = (path: string) => (p: string) => p.replace(/\/$/, '') === path
const regex = (re: RegExp) => (p: string) => re.test(p)

export const DEMO_HINTS: DemoHint[] = [
  {
    id: 'principal-dashboard', role: 'principal', match: exact('/admin'),
    title: 'Your school at a glance',
    body: 'Attendance, fee collection and alerts for all 400 students are live here. Open Students, Fees or Timetable from the sidebar.',
  },
  {
    id: 'principal-fees', role: 'principal', match: exact('/admin/fees'),
    title: 'Fees and dues',
    body: 'Most fees are paid, some are partial and about 15% are overdue with late fees. Reminders are switched on for you.',
  },
  {
    id: 'principal-students', role: 'principal', match: exact('/admin/students'),
    title: 'Every student, in two sections per class',
    body: 'Search by name or admission number, open a profile, and see parents and siblings linked together.',
  },
  {
    id: 'teacher-home', role: 'teacher', match: exact('/staff'),
    title: 'Your day as a teacher',
    body: 'You are class teacher of Class 6-A. See your classes, today\'s timetable and what needs your attention.',
  },
  {
    id: 'teacher-attendance', role: 'teacher', match: exact('/staff/attendance'),
    title: 'Mark attendance in seconds',
    body: 'Pick your class and mark absentees. Demo changes are never saved, so try anything.',
  },
  {
    id: 'teacher-timetable', role: 'teacher', match: exact('/staff/timetable'),
    title: 'Your weekly timetable',
    body: 'Periods, rooms and substitutions appear here when a colleague is absent.',
  },
  {
    id: 'parent-children', role: 'parent', match: exact('/parent'),
    title: 'Two children, one login',
    body: 'Anaya and Aarav share one parent account. Choose a child to see attendance, results and fees.',
  },
  {
    id: 'parent-child', role: 'parent', match: regex(/^\/parent\/child\/[^/]+\/?$/),
    title: 'Everything about one child',
    body: 'Attendance, academics, fees, library and timetable for this child are one tap away.',
  },
  {
    id: 'parent-fees', role: 'parent', match: regex(/^\/parent\/child\/[^/]+\/fees\/?$/),
    title: 'Fees for this child',
    body: 'Receipts and dues are listed here. Online payment is disabled in the demo.',
  },
  {
    id: 'student-home', role: 'student', match: exact('/student'),
    title: 'The student view',
    body: 'Timetable, assignments, grades and library loans for Ishaan, Class 9-A.',
  },
  {
    id: 'student-timetable', role: 'student', match: exact('/student/timetable'),
    title: 'Today\'s classes',
    body: 'Your weekly timetable with subjects and teachers.',
  },
  {
    id: 'student-grades', role: 'student', match: exact('/student/grades'),
    title: 'Marks and grades',
    body: 'Published results appear here with grades and rank.',
  },
]

export function hintFor(role: DemoHint['role'], pathname: string): DemoHint | undefined {
  return DEMO_HINTS.find((h) => h.role === role && h.match(pathname))
}
