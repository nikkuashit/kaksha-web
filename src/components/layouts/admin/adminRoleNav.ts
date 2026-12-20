/**
 * Specialist office roles (counsellor, clerk, accountant, nurse) use the admin
 * shell but only see, and may only open, the pages listed here. The API enforces
 * the same limits; this keeps the UI from offering pages that would only 403.
 */
import type { UserRole } from '../../../types/auth.types'
import type { NavSection } from '../navTypes'

export type SpecialistRole = 'counsellor' | 'clerk' | 'accountant' | 'nurse'

export const SPECIALIST_ROLES: readonly SpecialistRole[] = ['counsellor', 'clerk', 'accountant', 'nurse']

export function isSpecialistRole(role: UserRole | string | null | undefined): role is SpecialistRole {
  return (SPECIALIST_ROLES as readonly string[]).includes(role ?? '')
}

/** Nav item ids each specialist role sees in the sidebar/tabs. */
const NAV_ITEMS: Record<SpecialistRole, string[]> = {
  counsellor: ['behaviour', 'students', 'timetable-locate'],
  clerk: ['students', 'admissions', 'certificates', 'call-tasks', 'timetable-locate'],
  accountant: ['fees', 'call-tasks'],
  nurse: ['nurse'],
}

/** Route prefixes (or patterns) each specialist role may open. */
/** Every signed-in admin-shell user may open their own profile. */
const OWN_PROFILE = /^\/admin\/profile\/?$/

const ALLOWED_PATHS: Record<SpecialistRole, RegExp[]> = {
  counsellor: [/^\/admin\/behaviour(\/|$)/, /^\/admin\/students\/?$/, /^\/admin\/students\/[^/]+\/?$/, /^\/admin\/timetable\/locate\/?$/],
  clerk: [/^\/admin\/students\/?$/, /^\/admin\/students\/[^/]+\/?$/, /^\/admin\/admissions(\/|$)/, /^\/admin\/certificates(\/|$)/, /^\/admin\/call-tasks\/?$/, /^\/admin\/timetable\/locate\/?$/],
  accountant: [/^\/admin\/fees(\/|$)/, /^\/admin\/call-tasks\/?$/],
  nurse: [/^\/admin\/nurse(\/|$)/, /^\/admin\/students\/[^/]+\/health\/?$/],
}

export const SPECIALIST_LANDING: Record<SpecialistRole, string> = {
  counsellor: '/admin/behaviour',
  clerk: '/admin/students',
  accountant: '/admin/fees',
  nurse: '/admin/nurse',
}

/** Medical and counselling records: the API refuses them (403) for group viewers. */
const VIEWER_HIDDEN_ITEMS = new Set(['behaviour', 'nurse'])

/**
 * Admins and super admins see everything; specialists see their own items only.
 * A read-only group viewer additionally loses the pages the API blocks for them.
 */
export function sectionsForRole(
  sections: NavSection[],
  role: UserRole | undefined,
  groupViewer = false,
): NavSection[] {
  if (groupViewer) {
    sections = sections
      .map((s) => {
        const items = s.items.filter((i) => !VIEWER_HIDDEN_ITEMS.has(i.id))
        return { ...s, items, href: items[0]?.href ?? s.href }
      })
      .filter((s) => s.items.length > 0)
  }
  if (!isSpecialistRole(role)) {
    return sections
  }
  const allowed = new Set(NAV_ITEMS[role])
  return sections
    .map((s) => {
      const items = s.items.filter((i) => allowed.has(i.id))
      return { ...s, items, href: items[0]?.href ?? s.href }
    })
    .filter((s) => s.items.length > 0)
}

export function isAdminPathAllowed(role: UserRole | undefined, pathname: string): boolean {
  if (!isSpecialistRole(role)) {
    return true
  }
  const path = pathname.split(/[?#]/)[0]
  return OWN_PROFILE.test(path) || ALLOWED_PATHS[role].some((re) => re.test(path))
}
