/**
 * ParentLayout Component
 * Layout wrapper for parent pages (sidebar on desktop, bottom tabs + drawer on mobile)
 */

import { ReactNode } from 'react'
import { LayoutDashboard, Users, ClipboardCheck, FileSpreadsheet, Bus, FileText, Bell, CalendarOff } from 'lucide-react'
import { NotificationBell } from '../notifications'
import { PortalShell, type PortalNavItem } from './PortalShell'
import { parentSections } from './portalSections'

interface ParentLayoutProps {
  children: ReactNode
}

export const parentMenuItems: PortalNavItem[] = [
  { id: 'dashboard', labelKey: 'parent.dashboard', icon: LayoutDashboard, href: '/parent' },
  { id: 'children', labelKey: 'parent.children', icon: Users, href: '/parent/children' },
  { id: 'attendance', labelKey: 'parent.attendance', icon: ClipboardCheck, href: '/parent/attendance' },
  { id: 'grades', labelKey: 'parent.grades', icon: FileSpreadsheet, href: '/parent/results' },
  { id: 'leave', labelKey: 'parent.leave', icon: CalendarOff, href: '/parent/leave' },
  { id: 'bus', labelKey: 'parent.busTracking', icon: Bus, href: '/parent/bus-tracking' },
  { id: 'requests', labelKey: 'parent.requests', icon: FileText, href: '/parent/requests' },
  { id: 'notifications', labelKey: 'parent.notifications', icon: Bell, href: '/parent/notifications' },
]


export function ParentLayout({ children }: ParentLayoutProps) {
  return (
    <PortalShell
      portal="parent"
      requiredRoles={['parent']}
      accent="blue"
      rootHref="/parent"
      menuItems={parentMenuItems}
      sections={parentSections}
      bottomIds={['dashboard', 'attendance', 'grades', 'bus']}
      notificationPrefsHref="/parent/notifications/preferences"
      notifications={<NotificationBell />}
    >
      {children}
    </PortalShell>
  )
}
