import { test, expect, getRecorder, goto, expectHealthy, pickStudent, settle, type RoleKey } from './helpers'

const rec = getRecorder('03-roles')
test.afterEach(() => rec.flush())

interface RoleCase {
  role: RoleKey
  landing: RegExp
  landingPath: string
  sections: string[]
  tabs: string[]
  allowed: (id: string) => string
  allowedHeading: RegExp
  blocked: string
}

// Clerk and accountant also see Wellbeing: it holds the call-task queue (fee desk follow-ups).
const CASES: RoleCase[] = [
  { role: 'counsellor', landing: /\/admin\/behaviour/, landingPath: '/admin/behaviour', sections: ['Students', 'Wellbeing'], tabs: [],
    allowed: () => '/admin/students', allowedHeading: /^Students$/, blocked: '/admin/fees' },
  { role: 'clerk', landing: /\/admin\/students/, landingPath: '/admin/students', sections: ['Students', 'Wellbeing'], tabs: ['Students', 'Admissions', 'Certificates'],
    allowed: () => '/admin/admissions', allowedHeading: /Student Admission/i, blocked: '/admin/behaviour' },
  { role: 'accountant', landing: /\/admin\/fees/, landingPath: '/admin/fees', sections: ['Finance', 'Wellbeing'], tabs: [],
    allowed: () => '/admin/fees', allowedHeading: /Fee Management/i, blocked: '/admin/students' },
  { role: 'nurse', landing: /\/admin\/nurse/, landingPath: '/admin/nurse', sections: ['Wellbeing'], tabs: [],
    allowed: (id) => `/admin/students/${id}/health`, allowedHeading: /Student health/i, blocked: '/admin/students' },
]

test.describe('03 specialist roles', () => {
  for (const c of CASES) {
    test(`${c.role}: landing, nav, allowed page, blocked page`, async ({ open }) => {
      const s = await open(c.role, rec)
      const { page } = s
      const st = await pickStudent()

      await rec.step('landing page after login', async () => {
        await goto(page, '/auth')
        // an authenticated visitor is redirected to the role's dashboard; fall back to direct navigation
        await page.waitForURL(c.landing, { timeout: 8_000 }).catch(() => undefined)
        if (!c.landing.test(page.url())) {
          rec.add({ kind: 'note', test: c.role, role: c.role, page: page.url(), message: '/auth did not redirect to landing; navigated directly' })
          await goto(page, c.landingPath)
        }
        await expect.soft(page).toHaveURL(c.landing)
        await expectHealthy(page, `${c.role} landing`)
      })
      await rec.snap(page, `${c.role}-landing`)

      await rec.step('sidebar contains only the role sections', async () => {
        const names = (await page.locator('aside nav a').allInnerTexts()).map((t) => t.trim()).filter(Boolean).sort()
        expect.soft(names, `${c.role} sidebar: ${names.join(', ')}`).toEqual([...c.sections].sort())
        for (const t of c.tabs) {
          await expect.soft(page.getByRole('link', { name: new RegExp(`^\\s*${t}\\s*$`) }).first(), `tab ${t}`).toBeVisible()
        }
        // nothing from the admin-only menu
        await expect.soft(page.locator('aside nav').getByRole('link', { name: /^(Dashboard|System|People|Transport)$/ })).toHaveCount(0)
      })
      await rec.snap(page, `${c.role}-nav`)

      await rec.step('an allowed page opens', async () => {
        await goto(page, c.allowed(st.id))
        await expect.soft(page.getByText(/This page is not part of your role/i)).toHaveCount(0)
        await expect.soft(page.getByRole('heading', { name: c.allowedHeading }).first()).toBeVisible()
        await expectHealthy(page, `${c.role} allowed page`)
      })
      await rec.snap(page, `${c.role}-allowed`)

      await rec.step('a blocked page shows the access-denied panel', async () => {
        s.expectBlocked()
        await goto(page, c.blocked)
        const panel = page.getByRole('alert').filter({ hasText: /This page is not part of your role/i })
        await expect.soft(panel).toBeVisible()
        await expect.soft(panel.getByText(/can only open the pages in your menu/i)).toBeVisible()
        await expect.soft(panel.getByRole('link', { name: /Go to my page/i })).toBeVisible()
        await rec.snap(page, `${c.role}-blocked`)
        await panel.getByRole('link', { name: /Go to my page/i }).click()
        await settle(page)
        await expect.soft(page).toHaveURL(c.landing)
        s.expectOpen()
      })
    })
  }
})
