/**
 * StaffLayout Component
 * Layout wrapper for staff/teacher pages (sidebar on desktop, bottom tabs + drawer on mobile)
 */

import { ReactNode } from 'react'
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  FileSpreadsheet,
  BookOpen,
  Calendar,
  User,
  Bell,
  FileText,
  BarChart3,
  TrendingUp,
  CalendarDays,
  CalendarOff,
  UserRoundX,
  HeartHandshake,
  PhoneCall,
} from 'lucide-react'
import { NotificationBell } from '../notifications'
import { PendingLeaveBadge } from '../studentLeave/PendingLeaveBadge'
import { PortalShell, type PortalNavItem } from './PortalShell'
import { staffSections } from './portalSections'

interface StaffLayoutProps {
  children: ReactNode
}

export const staffMenuItems: PortalNavItem[] = [
  { id: 'dashboard', labelKey: 'staff.dashboard', icon: LayoutDashboard, href: '/staff' },
  { id: 'my-attendance', labelKey: 'staff.myAttendance', icon: ClipboardCheck, href: '/staff/my-attendance' },
  { id: 'classes', labelKey: 'staff.classes', tabLabelKey: 'staff.tabClasses', icon: GraduationCap, href: '/staff/classes' },
  { id: 'requests', labelKey: 'staff.requests', icon: FileText, href: '/staff/requests' },
  { id: 'attendance', labelKey: 'staff.attendance', tabLabelKey: 'staff.tabAttendance', icon: Calendar, href: '/staff/attendance' },
  { id: 'attendance-analytics', labelKey: 'staff.attendanceAnalytics', icon: TrendingUp, href: '/staff/attendance-analytics' },
  { id: 'grades', labelKey: 'staff.grades', icon: FileSpreadsheet, href: '/staff/grades' },
  { id: 'grades-analytics', labelKey: 'staff.gradesAnalytics', icon: BarChart3, href: '/staff/grades-analytics' },
  { id: 'assignments', labelKey: 'staff.assignments', icon: BookOpen, href: '/staff/assignments' },
  { id: 'timetable', labelKey: 'staff.timetable', icon: CalendarDays, href: '/staff/timetable' },
  { id: 'leave', labelKey: 'staff.leave', icon: CalendarOff, href: '/staff/leave' },
  { id: 'student-leave', labelKey: 'staff.studentLeave', icon: UserRoundX, href: '/staff/student-leave', badge: <PendingLeaveBadge /> },
  { id: 'behaviour', labelKey: 'staff.behaviour', icon: HeartHandshake, href: '/staff/behaviour' },
  { id: 'call-tasks', labelKey: 'staff.callTasks', icon: PhoneCall, href: '/staff/call-tasks' },
  { id: 'notifications', labelKey: 'staff.notifications', icon: Bell, href: '/staff/notifications' },
  { id: 'profile', labelKey: 'staff.profile', icon: User, href: '/staff/profile' },
]


export function StaffLayout({ children }: StaffLayoutProps) {
  return (
    <PortalShell
      portal="staff"
      requiredRoles={['school_staff']}
      accent="emerald"
      rootHref="/staff"
      menuItems={staffMenuItems}
      sections={staffSections}
      bottomIds={['classes', 'attendance', 'leave', 'timetable']}
      profileHref="/staff/profile"
      notifications={<NotificationBell />}
    >
      {children}
    </PortalShell>
  )
}
