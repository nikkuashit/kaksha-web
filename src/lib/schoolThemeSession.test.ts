import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { applySchoolTheme, cacheSchoolTheme, readCachedSchoolTheme } from './schoolTheme'
import { clearSession } from './http'
import { clearSelectedOrgSlug, selectOrgSlug } from './orgSlug'

const v = (name: string) => document.documentElement.style.getPropertyValue(name)
const originalLocation = window.location

describe('the school theme and sessions / school switches', () => {
  const assign = vi.fn()
  const reload = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('style')
    assign.mockReset()
    reload.mockReset()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { hostname: 'localhost', pathname: '/', origin: 'http://localhost', assign, reload },
    })
  })
  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation })
  })

  it('logout drops the cached theme', () => {
    cacheSchoolTheme('sunrise', '#1d4ed8')
    clearSession()
    expect(readCachedSchoolTheme()).toBeNull()
  })

  it('a group admin switching school resets the previous school theme before loading the next one', () => {
    localStorage.setItem('userRole', 'group_admin')
    cacheSchoolTheme('school-a', '#b91c1c', '#ffffff')
    applySchoolTheme('#b91c1c', '#ffffff')
    selectOrgSlug('school-b', { to: '/admin' })
    expect(readCachedSchoolTheme()).toBeNull()
    expect(v('--school-primary')).toBe('')
    expect(localStorage.getItem('selected_org_slug')).toBe('school-b')
    expect(assign).toHaveBeenCalledWith('/admin')
  })

  it('switching with a plain reload also resets, and going back to the group does too', () => {
    cacheSchoolTheme('school-a', '#b91c1c')
    applySchoolTheme('#b91c1c')
    selectOrgSlug('school-b')
    expect(reload).toHaveBeenCalled()
    expect(v('--school-primary')).toBe('')

    cacheSchoolTheme('school-b', '#15803d')
    applySchoolTheme('#15803d')
    clearSelectedOrgSlug('/group')
    expect(readCachedSchoolTheme()).toBeNull()
    expect(v('--school-primary')).toBe('')
    expect(assign).toHaveBeenCalledWith('/group')
  })

  it('logging out of a different tenant than the session started in clears the colour from the page', () => {
    localStorage.setItem('userRole', 'group_admin')
    localStorage.setItem('selected_org_slug', 'school-a')
    applySchoolTheme('#b91c1c')
    cacheSchoolTheme('school-a', '#b91c1c')
    clearSession() // selected_org_slug is part of the session: the tenant changes
    expect(v('--school-primary')).toBe('')
    expect(readCachedSchoolTheme()).toBeNull()
  })

  it('logging out of the same tenant keeps the login page in the school colour', () => {
    localStorage.setItem('userRole', 'school_admin')
    applySchoolTheme('#b91c1c')
    cacheSchoolTheme('school-a', '#b91c1c')
    clearSession()
    expect(v('--school-primary')).toBe('#b91c1c')
    expect(readCachedSchoolTheme()).toBeNull()
  })
})
