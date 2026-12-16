/**
 * Smoke: every admin route in adminNav.ts as e2e_admin, plus the other portals' home pages.
 * The route list is parsed from src/components/layouts/admin/adminNav.ts so it never drifts.
 */
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'
import { test, expect, getRecorder, goto, expectHealthy, pickStudent, apiGet, type RoleKey } from './helpers'

const rec = getRecorder('15-smoke')
test.afterEach(() => rec.flush())

const here = path.dirname(fileURLToPath(import.meta.url))
const navSrc = fs.readFileSync(path.join(here, '../src/components/layouts/admin/adminNav.ts'), 'utf8')

const navRoutes: string[] = []
for (const m of navSrc.matchAll(/\bitem\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'(\/admin[^']*)'/g)) navRoutes.push(m[3])
// `match: [...]` prefixes that are real pages, plus the sub-pages that have no tab of their own
const extraRoutes = [
  '/admin/reports/attendance',
  '/admin/reports/students',
  '/admin/certificates/issued',
  '/admin/certificates/requests',
  '/admin/certificates/templates',
  '/admin/certificates/register',
  '/admin/certificates/udise',
]
// super-admin only (hidden for school_admin): checked separately below
const SUPER_ONLY = new Set(['/admin/organizations', '/admin/pricing'])
const routes = [...new Set([...navRoutes, ...extraRoutes])].filter((r) => !SUPER_ONLY.has(r))

const slug = (r: string) => r.replace(/^\//, '').replace(/[^\w]+/g, '_') || 'root'

test('nav route list was parsed', () => {
  expect(navRoutes.length, 'routes parsed from adminNav.ts').toBeGreaterThan(50)
  rec.add({ kind: 'note', test: 'routes', role: '', page: '', message: `${routes.length} admin routes: ${routes.join(' ')}` })
})

test.describe('15 smoke: admin routes as e2e_admin', () => {
  for (const [i, route] of routes.entries()) {
    test(`admin ${route}`, async ({ open }) => {
      const s = await open('admin', rec)
      const { page } = s
      await rec.step(`visit ${route}`, async () => {
        await goto(page, route)
        await expect.soft(page, 'stayed on the route (no redirect to /auth)').not.toHaveURL(/\/auth/)
        await expectHealthy(page, route)
        await expect.soft(page.getByRole('heading').first(), 'has a heading').toBeVisible()
        await expect.soft(page.getByText(/This page is not part of your role/i)).toHaveCount(0)
      })
      await rec.snap(page, `${String(i + 1).padStart(2, '0')}-${slug(route)}`)
    })
  }

  test('admin detail pages: student, student health, section', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    const st = await pickStudent()
    const targets = [`/admin/students/${st.id}`, `/admin/students/${st.id}/health`]
    try {
      const secs = await apiGet<{ results?: { id: string }[] }>('admin', '/academics/sections/', { page_size: 1 })
      if (secs.results?.[0]) targets.push(`/admin/sections/${secs.results[0].id}`)
    } catch (e) {
      rec.add({ kind: 'note', test: 'detail', role: 'admin', page: '', message: `could not fetch a section: ${String(e)}` })
    }
    for (const t of targets) {
      await rec.step(`visit ${t}`, async () => {
        await goto(page, t)
        await expectHealthy(page, t)
        await rec.snap(page, `detail-${slug(t.replace(st.id, 'ID'))}`)
      })
    }
  })

  test('organizations (super-admin only) is not offered to school_admin', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.expectBlocked()
    await goto(page, '/admin')
    await expect.soft(page.locator('aside nav, nav').getByRole('link', { name: /Organizations/i })).toHaveCount(0)
    await goto(page, '/admin/organizations')
    await rec.snap(page, 'organizations-as-school-admin')
  })
})

test.describe('15 smoke: other portals', () => {
  const portals: { role: RoleKey; paths: string[] }[] = [
    { role: 'teacher', paths: ['/staff', '/staff/classes', '/staff/attendance', '/staff/timetable', '/staff/behaviour', '/staff/notifications', '/staff/profile'] },
    { role: 'parent', paths: ['/parent', '/parent/children', '/parent/attendance', '/parent/results', '/parent/notifications'] },
    { role: 'student', paths: ['/student', '/student/timetable', '/student/grades', '/student/attendance', '/student/assignments', '/student/profile'] },
  ]
  for (const p of portals) {
    for (const route of p.paths) {
      test(`${p.role} ${route}`, async ({ open }) => {
        const s = await open(p.role, rec)
        const { page } = s
        await rec.step(`visit ${route}`, async () => {
          await goto(page, route)
          await expect.soft(page).not.toHaveURL(/\/auth/)
          await expectHealthy(page, `${p.role} ${route}`)
          await expect.soft(page.getByRole('heading').first()).toBeVisible()
        })
        await rec.snap(page, `${p.role}-${slug(route)}`)
      })
    }
  }
})
