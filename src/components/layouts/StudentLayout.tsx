/**
 * StudentLayout Component
 * Layout wrapper for student pages (sidebar on desktop, bottom tabs + drawer on mobile)
 */

import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard,
  ClipboardCheck,
  FileSpreadsheet,
  User,
  Calendar,
  BookOpen,
  Award,
  Bell,
} from 'lucide-react'
import { PortalShell, type PortalNavItem } from './PortalShell'
import { studentSections } from './portalSections'
import { LayoutPageHeader, type LayoutHeaderProps } from './LayoutPageHeader'

interface StudentLayoutProps extends LayoutHeaderProps {
  children: ReactNode
}

export const studentMenuItems: PortalNavItem[] = [
  { id: 'dashboard', labelKey: 'student.dashboard', icon: LayoutDashboard, href: '/student' },
  { id: 'timetable', labelKey: 'student.timetable', icon: Calendar, href: '/student/timetable' },
  { id: 'attendance', labelKey: 'student.attendance', icon: ClipboardCheck, href: '/student/attendance' },
  { id: 'grades', labelKey: 'student.grades', icon: FileSpreadsheet, href: '/student/grades' },
  { id: 'assignments', labelKey: 'student.assignments', icon: BookOpen, href: '/student/assignments' },
  { id: 'achievements', labelKey: 'student.achievements', icon: Award, href: '/student/achievements' },
  { id: 'profile', labelKey: 'student.profile', icon: User, href: '/student/profile' },
]


export function StudentLayout({ children, title, description, actions }: StudentLayoutProps) {
  const { t } = useTranslation('nav')
  return (
    <PortalShell
      portal="student"
      requiredRoles={['student']}
      accent="emerald"
      rootHref="/student"
      menuItems={studentMenuItems}
      sections={studentSections}
      bottomIds={['dashboard', 'grades', 'attendance', 'timetable']}
      profileHref="/student/profile"
      notifications={
        <button
          type="button"
          aria-label={t('header.notifications')}
          className="relative p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
        >
          <Bell className="w-5 h-5 text-muted-foreground" aria-hidden />
          <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-600 rounded-full" aria-hidden />
        </button>
      }
    >
      <LayoutPageHeader title={title} description={description} actions={actions} />
      {children}
    </PortalShell>
  )
}
