import { describe, it, expect, beforeEach } from 'vitest'
import { clearLookIn, getLookIn, lookInActive, setLookIn } from './lookIn'
import { getActingSchoolSlug, getCurrentOrgSlug } from './orgSlug'
import { isReadOnlyUser } from './groupAccess'
import type { User } from '../types/auth.types'

const FUTURE = () => new Date(Date.now() + 10 * 60_000).toISOString()
const session = (over = {}) => ({ slug: 'sunrise', name: 'Sunrise Public School', reason: 'Fee report is blank', expires: FUTURE(), ...over })
const staff = { role: 'platform_staff' } as User

describe('look-in memory', () => {
  beforeEach(() => { localStorage.clear(); localStorage.setItem('userRole', 'platform_staff') })

  it('remembers an open look-in for a company team member', () => {
    setLookIn(session())
    expect(getLookIn()?.slug).toBe('sunrise')
    expect(lookInActive()).toBe(true)
  })

  it('forgets it once it has run out', () => {
    setLookIn(session({ expires: new Date(Date.now() - 1000).toISOString() }))
    expect(getLookIn()).toBeNull()
    expect(localStorage.getItem('platform_lookin')).toBeNull()
  })

  it('is ignored for everyone who is not a company team member', () => {
    setLookIn(session())
    for (const role of ['school_admin', 'super_admin', 'group_admin', 'parent']) {
      localStorage.setItem('userRole', role)
      expect(getLookIn()).toBeNull()
    }
  })

  it('survives broken stored data', () => {
    localStorage.setItem('platform_lookin', '{nope')
    expect(getLookIn()).toBeNull()
    localStorage.setItem('platform_lookin', '{"slug":"x"}')
    expect(getLookIn()).toBeNull()
  })

  it('clears', () => {
    setLookIn(session())
    clearLookIn()
    expect(getLookIn()).toBeNull()
  })
})

describe('what a look-in changes in the rest of the app', () => {
  beforeEach(() => { localStorage.clear(); localStorage.setItem('userRole', 'platform_staff') })

  it('makes every request name the school being looked at', () => {
    setLookIn(session())
    expect(getCurrentOrgSlug()).toBe('sunrise')
    expect(getActingSchoolSlug()).toBe('sunrise')
  })

  it('does not choose a school for a team member who is not looking in', () => {
    localStorage.setItem('selected_org_slug', 'sneaky')
    expect(getActingSchoolSlug()).toBeNull()
    expect(getCurrentOrgSlug()).not.toBe('sneaky')
  })

  it('makes the app read-only during a look-in, and only then', () => {
    expect(isReadOnlyUser(staff)).toBe(false)
    setLookIn(session())
    expect(isReadOnlyUser(staff)).toBe(true)
    expect(isReadOnlyUser({ role: 'school_admin' } as User)).toBe(false)
  })
})
