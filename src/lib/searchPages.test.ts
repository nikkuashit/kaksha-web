import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SEARCH_PAGES, searchPages, searchRoleFor, resultHref, ADMIN_STUDENT_DETAIL_ROUTE } from './searchPages'

const routesDir = path.resolve(__dirname, '../routes')

describe('search page registry', () => {
  it.each(SEARCH_PAGES.map((p) => [p.id, p.href]))('%s -> %s is a real route', (_id, href) => {
    const rel = href.replace(/^\//, '')
    const candidates = [`${rel}.tsx`, `${rel}/index.tsx`, `${rel.split('/')[0]}/index.tsx`.replace(/^$/, 'index.tsx')]
    const hit = rel.includes('/') || rel === 'admin' || rel === 'staff' || rel === 'parent' || rel === 'student'
      ? [`${rel}.tsx`, `${rel}/index.tsx`]
      : candidates
    expect(hit.some((f) => fs.existsSync(path.join(routesDir, f)))).toBe(true)
  })

  it('has unique ids', () => {
    expect(new Set(SEARCH_PAGES.map((p) => p.id)).size).toBe(SEARCH_PAGES.length)
  })

  it('finds the key pages by title or keyword, per role', () => {
    const hrefs = (q: string, r: Parameters<typeof searchPages>[1]) => searchPages(q, r).map((p) => p.href)
    expect(hrefs('fees', 'admin')[0]).toBe('/admin/fees')
    expect(hrefs('receipt', 'admin')).toContain('/admin/fees')
    expect(hrefs('timetable', 'admin')).toContain('/admin/timetable')
    expect(hrefs('import students', 'admin')).toContain('/admin/students')
    expect(hrefs('id cards', 'admin')[0]).toBe('/admin/id-cards')
    expect(hrefs('leave approvals', 'admin')[0]).toBe('/admin/leave-approvals')
    expect(hrefs('fees', 'staff')).toEqual([])
    expect(hrefs('timetable', 'staff')).toEqual(['/staff/timetable'])
    expect(hrefs('bus', 'parent')).toEqual(['/parent/bus-tracking'])
    expect(searchPages('f', 'admin')).toEqual([])
    expect(searchPages('fees', null)).toEqual([])
  })

  it('maps auth roles', () => {
    expect(searchRoleFor('super_admin')).toBe('admin')
    expect(searchRoleFor('school_staff')).toBe('staff')
    expect(searchRoleFor('nope')).toBeNull()
  })

  it('links students to the detail route only when it exists', () => {
    const exists = ['admin/students.$studentId.tsx', 'admin/students_.$studentId.index.tsx']
      .some((f) => fs.existsSync(path.join(routesDir, f)))
    expect(ADMIN_STUDENT_DETAIL_ROUTE).toBe(exists)
    const r = { type: 'student', id: 'abc', url: '/admin/students?search=ADM1' }
    expect(resultHref(r, 'admin')).toBe(exists ? '/admin/students/abc' : '/admin/students?search=ADM1')
    expect(resultHref(r, 'staff')).toBe('/admin/students?search=ADM1')
  })
})
