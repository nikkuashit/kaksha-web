import { describe, it, expect } from 'vitest'
import { getDashboardPathForRole } from './permissions'

describe('where each role lands after signing in', () => {
  it('sends the owner (super admin) and the company team to the company console', () => {
    expect(getDashboardPathForRole('super_admin')).toBe('/platform')
    expect(getDashboardPathForRole('platform_staff')).toBe('/platform')
  })

  it('keeps everyone else where they were', () => {
    expect(getDashboardPathForRole('school_admin')).toBe('/admin')
    expect(getDashboardPathForRole('group_admin')).toBe('/group')
    expect(getDashboardPathForRole('school_staff')).toBe('/staff')
    expect(getDashboardPathForRole('parent')).toBe('/parent')
    expect(getDashboardPathForRole('student')).toBe('/student')
  })
})
