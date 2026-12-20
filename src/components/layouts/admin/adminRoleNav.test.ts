import { describe, it, expect } from 'vitest'
import { buildAdminSections } from './adminNav'
import { isAdminPathAllowed, isSpecialistRole, sectionsForRole, SPECIALIST_LANDING } from './adminRoleNav'
import { ROLE_PERMISSIONS, getDashboardPathForRole, hasRolePermission } from '../../../config/permissions'
import { parseRole } from '../../../lib/roles'
import en from '../../../locales/en/nav.json'
import hi from '../../../locales/hi/nav.json'

const all = buildAdminSections(false)
const ids = (role: Parameters<typeof sectionsForRole>[1]) =>
  sectionsForRole(all, role).flatMap((s) => s.items.map((i) => i.id))

describe('specialist roles', () => {
  it('may always open their own profile page, and still nothing else outside their list', () => {
    for (const r of ['counsellor', 'clerk', 'accountant', 'nurse'] as const) {
      expect(isAdminPathAllowed(r, '/admin/profile')).toBe(true)
      expect(isAdminPathAllowed(r, '/admin/profile/')).toBe(true)
      expect(isAdminPathAllowed(r, '/admin/profile/extra')).toBe(false)
      expect(isAdminPathAllowed(r, '/admin/settings')).toBe(false)
    }
  })

  it('are recognised by parseRole and have permissions, landing page and labels', () => {
    for (const r of ['counsellor', 'clerk', 'accountant', 'nurse'] as const) {
      expect(parseRole(r)).toBe(r)
      expect(isSpecialistRole(r)).toBe(true)
      expect(ROLE_PERMISSIONS[r].length).toBeGreaterThan(0)
      expect(getDashboardPathForRole(r)).toBe(SPECIALIST_LANDING[r])
      expect(en.roles[r]).toBeTruthy()
      expect(hi.roles[r]).toBeTruthy()
    }
    expect(parseRole('janitor')).toBeNull()
    expect(isSpecialistRole('school_admin')).toBe(false)
  })

  it('each role sees only its own nav items', () => {
    expect(ids('counsellor').sort()).toEqual(['behaviour', 'students', 'timetable-locate'])
    expect(ids('clerk').sort()).toEqual(['admissions', 'call-tasks', 'certificates', 'students', 'timetable-locate'])
    expect(ids('accountant').sort()).toEqual(['call-tasks', 'fees'])
    expect(ids('nurse')).toEqual(['nurse'])
  })

  it('admins and teachers keep the full navigation', () => {
    expect(sectionsForRole(all, 'school_admin')).toBe(all)
    expect(sectionsForRole(all, 'super_admin')).toBe(all)
  })

  it('section landing href stays the first item', () => {
    for (const r of ['counsellor', 'clerk', 'accountant', 'nurse'] as const) {
      sectionsForRole(all, r).forEach((s) => expect(s.href).toBe(s.items[0].href))
    }
  })

  it('blocks each role from the others pages', () => {
    expect(isAdminPathAllowed('counsellor', '/admin/behaviour')).toBe(true)
    expect(isAdminPathAllowed('counsellor', '/admin/students/abc')).toBe(true)
    expect(isAdminPathAllowed('counsellor', '/admin/students/abc/health')).toBe(false)
    expect(isAdminPathAllowed('counsellor', '/admin/fees')).toBe(false)
    expect(isAdminPathAllowed('clerk', '/admin/admissions')).toBe(true)
    expect(isAdminPathAllowed('clerk', '/admin/behaviour')).toBe(false)
    expect(isAdminPathAllowed('clerk', '/admin/students/abc/health')).toBe(false)
    expect(isAdminPathAllowed('accountant', '/admin/fees')).toBe(true)
    expect(isAdminPathAllowed('accountant', '/admin/students')).toBe(false)
    expect(isAdminPathAllowed('accountant', '/admin/users')).toBe(false)
    expect(isAdminPathAllowed('nurse', '/admin/nurse')).toBe(true)
    expect(isAdminPathAllowed('nurse', '/admin/students/abc/health')).toBe(true)
    expect(isAdminPathAllowed('nurse', '/admin/students/abc')).toBe(false)
    expect(isAdminPathAllowed('nurse', '/admin/fees')).toBe(false)
    expect(isAdminPathAllowed('school_admin', '/admin/users')).toBe(true)
  })

  it('lets clerks and accountants open the call task queue, and nothing else of the hub', () => {
    for (const r of ['clerk', 'accountant'] as const) {
      expect(isAdminPathAllowed(r, '/admin/call-tasks')).toBe(true)
      expect(isAdminPathAllowed(r, '/admin/notifications/hub')).toBe(false)
    }
    for (const r of ['counsellor', 'nurse'] as const) {
      expect(isAdminPathAllowed(r, '/admin/call-tasks')).toBe(false)
    }
    expect(isAdminPathAllowed('school_admin', '/admin/notifications/hub')).toBe(true)
  })

  it('permission matrix keeps roles apart', () => {
    expect(hasRolePermission('accountant', 'fees', 'edit')).toBe(true)
    expect(hasRolePermission('accountant', 'students', 'view')).toBe(false)
    expect(hasRolePermission('counsellor', 'students', 'edit')).toBe(false)
    expect(hasRolePermission('clerk', 'fees', 'view')).toBe(false)
    expect(hasRolePermission('nurse', 'students', 'view')).toBe(false)
  })
})

describe('wellbeing strings', () => {
  it('exist in English and Hindi with the same keys', () => {
    const keys = (o: Record<string, unknown>, p = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? keys(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]))
    expect(keys(hi.wellbeing as never).sort()).toEqual(keys(en.wellbeing as never).sort())
    expect(keys(hi.roleAccess as never).sort()).toEqual(keys(en.roleAccess as never).sort())
  })
})
