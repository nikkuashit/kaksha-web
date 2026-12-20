import { describe, it, expect } from 'vitest'

// Source-level guards for wiring bugs that are about WHICH layout/guard a route
// uses and which HTTP client it calls (the layouts embed ProtectedRoute roles).
const sources = import.meta.glob('./**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>
const src = (p: string) => {
  const s = sources[p]
  if (typeof s !== 'string') {throw new Error(`missing ${p}`)}
  return s
}

describe('route layouts and guards', () => {
  it.each([
    ['./student/certificates/request.tsx', 'StudentLayout'],
    ['./student/certificates/my-requests.tsx', 'StudentLayout'],
    ['./student/certificates/download.$certificateId.tsx', 'StudentLayout'],
    ['./parent/results.tsx', 'ParentLayout'],
    ['./parent/bus-tracking.tsx', 'ParentLayout'],
    ['./staff/driver-tracking.tsx', 'StaffLayout'],
  ])('%s uses %s and not AdminLayout', (file, layout) => {
    const s = src(file)
    expect(s).toContain(`<${layout}>`)
    expect(s).not.toContain('AdminLayout')
  })

  it('legacy bus-tracking-enhanced route only redirects to the canonical page', () => {
    const s = src('./parent/bus-tracking-enhanced.tsx')
    expect(s).toContain('redirect(')
    expect(s).toContain('/parent/bus-tracking')
    expect(s).not.toContain('ParentLayout')
  })

  it('no route uses raw fetch() (it would skip the tenant header)', () => {
    const offenders = Object.entries(sources)
      .filter(([, s]) => /(^|[^.\w])fetch\(/.test(s))
      .map(([f]) => f)
    expect(offenders).toEqual([])
  })

  it('no Math.random fake data in student attendance / reports dashboard', () => {
    expect(src('./student/attendance.tsx')).not.toContain('Math.random')
    expect(src('./admin/reports/dashboard.tsx')).not.toContain('Math.random')
  })

  it('admin settings does not hard-code localhost', () => {
    expect(src('./admin/settings.tsx')).not.toContain('"http://localhost:8000/admin/"')
  })
})

describe('portal layout routes keep the shell mounted', () => {
  it.each([
    ['./parent.tsx', 'ParentLayout', "createFileRoute('/parent')"],
    ['./staff.tsx', 'StaffLayout', "createFileRoute('/staff')"],
    ['./student.tsx', 'StudentLayout', "createFileRoute('/student')"],
    ['./admin.tsx', 'AdminLayout', "createFileRoute('/admin')"],
    ['./platform/route.tsx', 'PlatformLayout', "createFileRoute('/platform')"],
  ])('%s mounts %s once around an Outlet', (file, layout, route) => {
    const s = src(file)
    expect(s).toContain(route)
    expect(s).toContain(`<${layout}>`)
    expect(s).toContain('<Outlet />')
  })
})

