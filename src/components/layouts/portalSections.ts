/**
 * How the parent, staff and student portals group their pages: each section is one sidebar entry and its pages
 * are the tabs under the header (same model as the school admin shell). Plain data: no components here.
 */
import { LayoutDashboard, Users, ClipboardCheck, FileSpreadsheet, FileText, Bell, GraduationCap, User, BookOpen } from 'lucide-react'
import type { PortalSection } from './PortalShell'

export const parentSections: PortalSection[] = [
  { id: 'home', icon: LayoutDashboard, itemIds: ['dashboard'] },
  { id: 'child', icon: Users, itemIds: ['children', 'attendance', 'grades'] },
  { id: 'requests', icon: FileText, itemIds: ['leave', 'requests'] },
  { id: 'updates', icon: Bell, itemIds: ['bus', 'notifications'] },
]

export const staffSections: PortalSection[] = [
  { id: 'home', icon: LayoutDashboard, itemIds: ['dashboard'] },
  { id: 'teaching', icon: GraduationCap, itemIds: ['classes', 'timetable', 'assignments'] },
  { id: 'attendance', icon: ClipboardCheck, itemIds: ['attendance', 'attendance-analytics'] },
  { id: 'grades', icon: FileSpreadsheet, itemIds: ['grades', 'grades-analytics'] },
  { id: 'students', icon: Users, itemIds: ['student-leave', 'behaviour', 'call-tasks', 'requests'] },
  { id: 'me', icon: User, itemIds: ['my-attendance', 'leave', 'notifications', 'profile'] },
]

export const studentSections: PortalSection[] = [
  { id: 'home', icon: LayoutDashboard, itemIds: ['dashboard'] },
  { id: 'study', icon: BookOpen, itemIds: ['timetable', 'attendance', 'assignments', 'grades'] },
  { id: 'me', icon: User, itemIds: ['achievements', 'profile'] },
]
