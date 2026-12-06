/**
 * Public demo ("Demo Academy") session helpers, shared by the /demo route, the
 * demo banner and the signup wizard's demo step.
 *
 * A demo session is a normal session (same localStorage keys as a real login)
 * plus three flags: demo_mode, demo_role and demo_org_slug. The API makes every
 * demo account read-only and never sends messages or takes payments for it.
 */
import { signupService, type DemoLoginResponse } from '../services/api/signupApi'
import { storeAuthResponse } from '../services/api/authService'
import { clearSession } from './http'
import { applyOrgSlugHeader } from './orgSlug'
import { getDashboardPathForRole } from '../config/permissions'
import { parseRole } from './roles'

export const DEMO_ROLES = ['principal', 'teacher', 'parent', 'student'] as const
export type DemoRole = (typeof DEMO_ROLES)[number]

export const DEMO_ROLE_LABELS: Record<DemoRole, string> = {
  principal: 'Principal',
  teacher: 'Teacher',
  parent: 'Parent',
  student: 'Student',
}

/** Fired on window whenever a demo session starts or any session is cleared. */
export const DEMO_CHANGE_EVENT = 'kaksha:demo-session-change'

/** Where each demo role lands (mirrors the normal role based redirect). */
const FALLBACK_HOME: Record<DemoRole, string> = {
  principal: '/admin',
  teacher: '/staff',
  parent: '/parent',
  student: '/student',
}

/** `?role=` value to a demo role; anything unknown falls back to principal. */
export function parseDemoRole(raw: unknown): DemoRole {
  return typeof raw === 'string' && (DEMO_ROLES as readonly string[]).includes(raw.toLowerCase())
    ? (raw.toLowerCase() as DemoRole)
    : 'principal'
}

export function isDemoSession(): boolean {
  return localStorage.getItem('demo_mode') === 'true' && !!localStorage.getItem('token')
}

export function getDemoRole(): DemoRole {
  return parseDemoRole(localStorage.getItem('demo_role'))
}

/** The org slug a demo session must send (so a dev/subdomain default never overrides it). */
export function getDemoOrgSlug(): string | null {
  return localStorage.getItem('demo_mode') === 'true' ? localStorage.getItem('demo_org_slug') : null
}

/** Home page for a demo login response: the existing role based redirect. */
export function demoHomePath(data: Pick<DemoLoginResponse, 'user'> & { role?: string }): string {
  const role = parseRole(data.user?.role)
  return role ? getDashboardPathForRole(role) : FALLBACK_HOME[parseDemoRole(data.role)]
}

/**
 * Signs the visitor into the demo school as `role`, replacing whatever session
 * was there (nothing carries over between roles). Resolves with the response
 * and the path to open.
 */
export async function startDemoSession(role: DemoRole = 'principal') {
  clearSession()
  const data = await signupService.demoLogin(role)
  storeAuthResponse(data)
  localStorage.setItem('demo_mode', 'true')
  localStorage.setItem('demo_role', role)
  localStorage.setItem('demo_org_slug', data.organization.slug)
  applyOrgSlugHeader(data.organization.slug)
  window.dispatchEvent(new Event(DEMO_CHANGE_EVENT))
  return { data, path: demoHomePath(data) }
}

/** Ends the demo session (used by "Create my school"). */
export function endDemoSession() {
  clearSession()
}

// ---- guide hints -----------------------------------------------------------
const HINT_PREFIX = 'demo_hint_dismissed:'

export function isHintDismissed(id: string): boolean {
  return localStorage.getItem(HINT_PREFIX + id) === '1'
}

export function dismissHint(id: string) {
  localStorage.setItem(HINT_PREFIX + id, '1')
}
