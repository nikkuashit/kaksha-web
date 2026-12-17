import type { UserRole } from '../types/auth.types'

export const VALID_ROLES: readonly UserRole[] = [
  'super_admin',
  'group_admin',
  'platform_staff',
  'school_admin',
  'school_staff',
  'counsellor',
  'clerk',
  'accountant',
  'nurse',
  'parent',
  'student',
]

/**
 * Returns the role if it is one the app knows, otherwise null. An unknown or
 * missing role must never be silently downgraded to "student": callers treat
 * null as an invalid/unauthenticated session.
 */
export function parseRole(role: unknown): UserRole | null {
  return typeof role === 'string' && (VALID_ROLES as readonly string[]).includes(role)
    ? (role as UserRole)
    : null
}
