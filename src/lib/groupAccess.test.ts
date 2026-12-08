import { describe, it, expect, beforeEach, vi } from 'vitest'
import { isReadOnlyUser } from './groupAccess'
import { selectOrgSlug, clearSelectedOrgSlug } from './orgSlug'
import { clearSession } from './http'
import type { User } from '../types/auth.types'

const user = (memberships: User['group_memberships']) => ({ role: 'group_admin', group_memberships: memberships }) as User
const owner = { group_id: 'A', group_name: 'A', role: 'owner' as const }
const viewer = { group_id: 'B', group_name: 'B', role: 'viewer' as const }

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('userRole', 'group_admin')
  localStorage.setItem('selected_org_slug', 'school-in-b')
})

describe('isReadOnlyUser uses the CURRENT school group role', () => {
  it('owner of A but acting in a school of B (viewer) is read-only', () => {
    localStorage.setItem('acting_group_id', 'B')
    expect(isReadOnlyUser(user([owner, viewer]))).toBe(true)
  })

  it('viewer of B but acting in a school of A (owner) can edit', () => {
    localStorage.setItem('acting_group_id', 'A')
    expect(isReadOnlyUser(user([owner, viewer]))).toBe(false)
  })

  it('numeric membership ids match the stored string id', () => {
    localStorage.setItem('acting_group_id', '7')
    expect(isReadOnlyUser(user([{ group_id: 7, group_name: 'G', role: 'owner' }]))).toBe(false)
  })

  it('a school whose group the user does not belong to is read-only', () => {
    localStorage.setItem('acting_group_id', 'Z')
    expect(isReadOnlyUser(user([owner]))).toBe(true)
  })

  it('with no group known, owning only SOME groups does not unlock editing', () => {
    expect(isReadOnlyUser(user([owner, viewer]))).toBe(true)
    expect(isReadOnlyUser(user([owner]))).toBe(false)
  })

  it('the remembered acting role still wins', () => {
    localStorage.setItem('acting_group_role', 'viewer')
    localStorage.setItem('acting_group_id', 'A')
    expect(isReadOnlyUser(user([owner]))).toBe(true)
  })
})

describe('acting group id bookkeeping', () => {
  it('selectOrgSlug stores it and clearSelectedOrgSlug forgets it', () => {
    vi.stubGlobal('location', { ...window.location, assign: vi.fn(), reload: vi.fn() })
    selectOrgSlug('s', { to: '/admin', groupRole: 'owner', groupId: 5 })
    expect(localStorage.getItem('acting_group_id')).toBe('5')
    selectOrgSlug('s', { to: '/admin' })
    expect(localStorage.getItem('acting_group_id')).toBeNull()
    localStorage.setItem('acting_group_id', '5')
    clearSelectedOrgSlug('/group')
    expect(localStorage.getItem('acting_group_id')).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('logout clears group state (S4-4b)', () => {
  it('removes the remembered group selection and acting group', () => {
    localStorage.setItem('kaksha.group.selected', 'g-9')
    localStorage.setItem('acting_group_id', '9')
    clearSession()
    expect(localStorage.getItem('kaksha.group.selected')).toBeNull()
    expect(localStorage.getItem('acting_group_id')).toBeNull()
  })
})
