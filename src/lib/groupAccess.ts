import type { User } from '../types/auth.types'
import { getActingGroupId, getActingGroupRole, getActingSchoolSlug } from './orgSlug'
import { lookInActive } from './lookIn'

/**
 * True for a group_admin acting inside a school with viewer access. The decision
 * is about the group that owns the CURRENT school, in this order:
 *  1. the role the school was opened with;
 *  2. the user's membership of that school's group (its id is remembered too);
 *  3. group unknown: read-only unless the user owns every group they belong to
 *     (never "owner of some other group" - that would unlock a viewer's school).
 * (The API enforces this regardless; this only decides what the UI offers.)
 */
export function isReadOnlyUser(user: User | null): boolean {
  if (user?.role === 'platform_staff') {return lookInActive()}      // a look-in never changes anything
  if (!user || user.role !== 'group_admin' || !getActingSchoolSlug()) {return false}
  const acting = getActingGroupRole()
  if (acting) {return acting === 'viewer'}
  const memberships = user.group_memberships ?? []
  const groupId = getActingGroupId()
  if (groupId) {
    const own = memberships.find((m) => String(m.group_id) === groupId)
    return !own || own.role === 'viewer'
  }
  return memberships.length > 0 && !memberships.every((m) => m.role === 'owner')
}
