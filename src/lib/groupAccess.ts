import type { User } from '../types/auth.types'
import { getActingGroupRole, getActingSchoolSlug } from './orgSlug'

/**
 * True for a group_admin acting inside a school with viewer access. The role
 * they opened the school with is remembered; if unknown, they are read-only
 * unless they own at least one group. (The API enforces this regardless.)
 */
export function isReadOnlyUser(user: User | null): boolean {
  if (!user || user.role !== 'group_admin' || !getActingSchoolSlug()) {return false}
  const acting = getActingGroupRole()
  if (acting) {return acting === 'viewer'}
  const memberships = user.group_memberships ?? []
  return memberships.length > 0 && !memberships.some((m) => m.role === 'owner')
}
