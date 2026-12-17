import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { buildAdminSections, resolveAdminNav } from './adminNav'
import { resolveActiveNav } from '../navTypes'
import en from '../../../locales/en/nav.json'
import hi from '../../../locales/hi/nav.json'

const adminRoutesDir = path.resolve(__dirname, '../../../routes/admin')

function staticAdminRoutePaths(dir = adminRoutesDir, prefix = '/admin'): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('-')) {continue}
    if (entry.isDirectory()) {
      out.push(...staticAdminRoutePaths(path.join(dir, entry.name), `${prefix}/${entry.name}`))
      continue
    }
    if (!entry.name.endsWith('.tsx') || entry.name.endsWith('.test.tsx')) {continue}
    // `notifications_.hub.tsx` is the route /admin/notifications/hub (the underscore only un-nests it)
    const base = entry.name.replace(/\.tsx$/, '').replace(/_\./g, '/')
    if (base === 'index' || base.includes('$')) {continue}
    out.push(`${prefix}/${base}`)
  }
  return out
}

const sections = buildAdminSections(true)
const allItems = sections.flatMap((s) => s.items)

describe('admin nav model', () => {
  it('has at most 11 sections and at most 8 tabs per section', () => {
    expect(sections.length).toBeLessThanOrEqual(11)
    sections.forEach((s) => expect(s.items.length).toBeLessThanOrEqual(8))
  })

  it('section landing href is its first item and ids are unique', () => {
    sections.forEach((s) => {
      expect(s.href).toBe(s.items[0].href)
      expect(s.items.some((i) => i.href === s.href)).toBe(true)
    })
    expect(new Set(sections.map((s) => s.id)).size).toBe(sections.length)
    expect(new Set(allItems.map((i) => i.id)).size).toBe(allItems.length)
    expect(new Set(allItems.map((i) => i.href)).size).toBe(allItems.length)
  })

  it('covers every static admin route page with exactly one owning item', () => {
    const routes = staticAdminRoutePaths()
    expect(routes.length).toBeGreaterThan(40)
    routes.forEach((route) => {
      const hit = resolveAdminNav(sections, route)
      expect(hit, route).not.toBeNull()
    })
    // index pages of folders are reachable too
    ;['/admin', '/admin/certificates', '/admin/communications', '/admin/library', '/admin/reports', '/admin/timetable', '/admin/visitors'].forEach(
      (route) => expect(resolveAdminNav(sections, route), route).not.toBeNull()
    )
    // every item owns at least one route file (no dead tabs)
    const owned = new Set(
      [...routes, '/admin', '/admin/communications', '/admin/library', '/admin/reports', '/admin/timetable', '/admin/visitors', '/admin/certificates']
        .map((r) => resolveAdminNav(sections, r)?.item.id)
    )
    allItems.forEach((i) => expect(owned.has(i.id), i.id).toBe(true))
  })

  it('hides super-admin-only items for school admins', () => {
    const school = buildAdminSections(false).flatMap((s) => s.items.map((i) => i.id))
    expect(school).not.toContain('organizations')
    expect(school).not.toContain('groups')
    expect(school).not.toContain('pricing')
    expect(allItems.map((i) => i.id)).toContain('organizations')
    expect(allItems.map((i) => i.id)).toContain('groups')
    expect(allItems.map((i) => i.id)).toContain('pricing')
    expect(buildAdminSections(false).every((s) => s.items.length > 0)).toBe(true)
  })

  it('puts School groups in the System section, super admin only, owning /admin/groups', () => {
    const system = sections.find((s) => s.id === 'system')
    expect(system?.items.map((i) => i.id)).toContain('groups')
    expect(resolveAdminNav(sections, '/admin/groups')?.item.id).toBe('groups')
    expect(buildAdminSections(false).flatMap((s) => s.items).some((i) => i.href === '/admin/groups')).toBe(false)
  })

  it('puts Pricing in the System section, super admin only, owning /admin/pricing', () => {
    const system = sections.find((s) => s.id === 'system')
    expect(system?.items.map((i) => i.id)).toContain('pricing')
    expect(resolveAdminNav(sections, '/admin/pricing')?.item.id).toBe('pricing')
    expect(buildAdminSections(false).flatMap((s) => s.items).some((i) => i.href === '/admin/pricing')).toBe(false)
  })

  it('puts Alerts & reminders in Communication (school admin) and Call tasks in Wellbeing', () => {
    const comm = buildAdminSections(false).find((s) => s.id === 'communication')
    expect(comm?.items.map((i) => i.id)).toContain('alerts-hub')
    expect(comm?.items.length).toBeLessThanOrEqual(8)
    expect(resolveAdminNav(sections, '/admin/notifications/hub')?.item.id).toBe('alerts-hub')
    // the plain notification inbox keeps its own tab (longest match wins)
    expect(resolveAdminNav(sections, '/admin/notifications')?.item.id).toBe('notifications')
    expect(resolveAdminNav(sections, '/admin/call-tasks')?.section.id).toBe('wellbeing')
    expect(resolveAdminNav(sections, '/admin/call-tasks')?.item.id).toBe('call-tasks')
    expect(allItems.find((i) => i.id === 'alerts-hub')?.superAdminOnly).toBeFalsy()
  })

  it('puts the onboarding import in the System section', () => {
    const system = sections.find((s) => s.id === 'system')
    expect(system?.items.map((i) => i.id)).toContain('onboarding')
    expect(resolveAdminNav(sections, '/admin/onboarding')?.item.id).toBe('onboarding')
  })

  it('has English and Hindi labels for every section and item', () => {
    for (const bundle of [en, hi] as { adminNav: { section: Record<string, string>; item: Record<string, string> } }[]) {
      sections.forEach((s) => expect(bundle.adminNav.section[s.id], s.id).toBeTruthy())
      allItems.forEach((i) => expect(bundle.adminNav.item[i.id], i.id).toBeTruthy())
    }
  })
})

describe('active nav resolution', () => {
  const at = (p: string) => {
    const r = resolveAdminNav(sections, p)
    return r ? `${r.section.id}/${r.item.id}` : null
  }

  it('resolves /admin (with or without trailing slash) to Dashboard overview', () => {
    expect(at('/admin')).toBe('dashboard/overview')
    expect(at('/admin/')).toBe('dashboard/overview')
  })

  it('does not treat /admin as a prefix of other pages', () => {
    expect(at('/admin/unknown-page')).toBeNull()
  })

  it('longest match wins', () => {
    expect(at('/admin/reports')).toBe('dashboard/reports')
    expect(at('/admin/reports/absentees')).toBe('students/absentees')
    expect(at('/admin/reports/fees')).toBe('finance/fee-reports')
    expect(at('/admin/reports/attendance')).toBe('dashboard/reports')
    expect(at('/admin/reports/dashboard')).toBe('dashboard/analytics')
    expect(at('/admin/timetable')).toBe('classes/timetable')
    expect(at('/admin/timetable/substitutions')).toBe('classes/substitutions')
  })

  it('keeps detail routes on the parent tab', () => {
    expect(at('/admin/students/abc-123')).toBe('students/students')
    expect(at('/admin/students/abc-123/health')).toBe('students/students')
    expect(at('/admin/sections/42')).toBe('classes/sections')
    expect(at('/admin/requests/9')).toBe('dashboard/requests')
    expect(at('/admin/certificates/request/7')).toBe('students/certificates')
  })

  it('ignores trailing slashes and query strings, and does not match partial segments', () => {
    expect(at('/admin/students/')).toBe('students/students')
    expect(at('/admin/students?search=x')).toBe('students/students')
    expect(at('/admin/studentsX')).toBeNull()
  })

  it('is generic (custom root, match prefixes)', () => {
    const custom = [
      {
        id: 'a',
        label: 'a',
        fallback: 'A',
        icon: sections[0].icon,
        href: '/x',
        items: [{ id: 'one', label: 'one', fallback: 'One', href: '/x', match: ['/x/detail'] }],
      },
    ]
    expect(resolveActiveNav(custom, '/x/detail/1')?.item.id).toBe('one')
    expect(resolveActiveNav(custom, '/x/other', '/x')).toBeNull()
  })
})
