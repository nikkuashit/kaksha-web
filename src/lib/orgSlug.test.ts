import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { slugFromHostname } from './orgSlug'

describe('slugFromHostname', () => {
  it.each([
    ['springfield.kaksha.curiositydesk.com', 'springfield'],
    ['SPRINGFIELD.kaksha.curiositydesk.com', 'springfield'],
    ['kaksha.curiositydesk.com', undefined], // bare product domain
    ['api.kaksha.curiositydesk.com', undefined], // reserved
    ['www.kaksha.curiositydesk.com', undefined],
    ['localhost', undefined],
    ['www.example.com', undefined], // unrelated hosts are not tenants
  ])('%s -> %s', (host, expected) => {
    expect(slugFromHostname(host)).toBe(expected)
  })
})

describe('getCurrentOrgSlug override (WEB-TEN-F04)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ignores a stored school override for a non super_admin', async () => {
    localStorage.setItem('selected_org_slug', 'other-school')
    localStorage.setItem('userRole', 'school_admin')
    const { getCurrentOrgSlug } = await import('./orgSlug')
    expect(getCurrentOrgSlug()).not.toBe('other-school')
  })

  it('ignores a stored override when logged out', async () => {
    localStorage.setItem('selected_org_slug', 'other-school')
    const { getCurrentOrgSlug } = await import('./orgSlug')
    expect(getCurrentOrgSlug()).not.toBe('other-school')
  })

  it('honours the override for super_admin', async () => {
    localStorage.setItem('selected_org_slug', 'other-school')
    localStorage.setItem('userRole', 'super_admin')
    const { getCurrentOrgSlug } = await import('./orgSlug')
    expect(getCurrentOrgSlug()).toBe('other-school')
  })
})

describe('group_admin school selection', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('honours the stored school for group_admin', async () => {
    localStorage.setItem('selected_org_slug', 'sunrise-south')
    localStorage.setItem('userRole', 'group_admin')
    const { getCurrentOrgSlug, getActingSchoolSlug } = await import('./orgSlug')
    expect(getCurrentOrgSlug()).toBe('sunrise-south')
    expect(getActingSchoolSlug()).toBe('sunrise-south')
  })

  it.each(['school_admin', 'school_staff', 'accountant', 'parent', 'student', 'counsellor'])(
    'ignores the stored school for %s',
    async (role) => {
      localStorage.setItem('selected_org_slug', 'sunrise-south')
      localStorage.setItem('userRole', role)
      const { getCurrentOrgSlug, getActingSchoolSlug } = await import('./orgSlug')
      expect(getCurrentOrgSlug()).not.toBe('sunrise-south')
      expect(getActingSchoolSlug()).toBeNull()
    },
  )

  it('only reports an acting school for group_admin (not super_admin)', async () => {
    localStorage.setItem('selected_org_slug', 'x')
    localStorage.setItem('userRole', 'super_admin')
    const { getActingSchoolSlug } = await import('./orgSlug')
    expect(getActingSchoolSlug()).toBeNull()
  })
})

describe('selectOrgSlug / clearSelectedOrgSlug', () => {
  const assign = vi.fn()
  const reload = vi.fn()
  const original = window.location

  beforeEach(() => {
    localStorage.clear()
    assign.mockReset()
    reload.mockReset()
    Object.defineProperty(window, 'location', { configurable: true, value: { ...original, assign, reload, hostname: 'localhost' } })
  })
  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: original })
  })

  it('stores the school and group role and navigates to the target page', async () => {
    const { selectOrgSlug, getActingGroupRole } = await import('./orgSlug')
    localStorage.setItem('userRole', 'group_admin')
    selectOrgSlug('sunrise-north', { to: '/admin', groupRole: 'viewer' })
    expect(localStorage.getItem('selected_org_slug')).toBe('sunrise-north')
    expect(getActingGroupRole()).toBe('viewer')
    expect(assign).toHaveBeenCalledWith('/admin')
    expect(reload).not.toHaveBeenCalled()
  })

  it('reloads when no target is given (super_admin switcher) and drops a stale group role', async () => {
    const { selectOrgSlug, getActingGroupRole } = await import('./orgSlug')
    localStorage.setItem('acting_group_role', 'owner')
    selectOrgSlug('other')
    expect(reload).toHaveBeenCalled()
    expect(getActingGroupRole()).toBeNull()
  })

  it('clearing forgets the school and role and goes back to the group page', async () => {
    const { clearSelectedOrgSlug } = await import('./orgSlug')
    localStorage.setItem('selected_org_slug', 'sunrise-north')
    localStorage.setItem('acting_group_role', 'owner')
    clearSelectedOrgSlug('/group')
    expect(localStorage.getItem('selected_org_slug')).toBeNull()
    expect(localStorage.getItem('acting_group_role')).toBeNull()
    expect(assign).toHaveBeenCalledWith('/group')
  })
})
