import { describe, it, expect, beforeEach } from 'vitest'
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
