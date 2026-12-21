/**
 * 25 mobile: every key screen must fit a phone. For each role and route (run at E2E_VIEWPORT, default 390x844):
 *  - the page itself must not scroll sideways (scrollWidth <= viewport),
 *  - no element may stick out of the viewport unless it sits inside its own horizontal scroll area,
 *  - a full-page screenshot is saved to /tmp/kaksha-e2e/shots/25-mobile-visual for a human to look at.
 *
 *   E2E_VIEWPORT=390x844 ./e2e-features/run.sh 25
 */
import { expect, getRecorder, goto, test, viewportFromEnv, type RoleKey } from './helpers'
import type { Page } from '@playwright/test'

const rec = getRecorder('25-mobile-visual')

interface Overflow { viewport: number; scrollWidth: number; offenders: string[] }

async function measureOverflow(page: Page): Promise<Overflow> {
  return page.evaluate(() => {
    const viewport = document.documentElement.clientWidth
    const offenders: string[] = []
    const inScrollAreaOrFixed = (el: Element) => {
      for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p)
        if (cs.position === 'fixed') return true // drawers and bars slide in from off-screen on purpose
        if (p !== el && /(auto|scroll|hidden|clip)/.test(cs.overflowX)) return true
      }
      return false
    }
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.right <= viewport + 1 && r.left >= -1) continue
      if (r.right <= 0) continue // parked off-screen to the left on purpose (skip links, hidden labels)
      if (inScrollAreaOrFixed(el)) continue
      offenders.push(`${el.tagName.toLowerCase()}.${String((el as HTMLElement).className ?? '').replace(/\s+/g, '.').slice(0, 70)} (right ${Math.round(r.right)})`)
      if (offenders.length >= 8) break
    }
    return { viewport, scrollWidth: document.documentElement.scrollWidth, offenders }
  })
}

const slug = (route: string) => route.replace(/^\//, '').replace(/[^\w]+/g, '-') || 'home'

const ROUTES: { role: RoleKey; paths: string[] }[] = [
  { role: 'admin', paths: ['/admin', '/admin/students', '/admin/attendance', '/admin/fees', '/admin/communications/announcements', '/admin/exams', '/admin/timetable', '/admin/settings'] },
  { role: 'teacher', paths: ['/staff', '/staff/attendance', '/staff/grades', '/staff/leave', '/staff/timetable', '/staff/classes'] },
  { role: 'parent', paths: ['/parent', '/parent/children', '/parent/attendance', '/parent/results', '/parent/leave', '/parent/notifications'] },
  { role: 'student', paths: ['/student', '/student/attendance', '/student/timetable', '/student/grades', '/student/assignments'] },
]

test.describe('25 mobile: key screens fit the screen', () => {
  for (const group of ROUTES) {
    for (const route of group.paths) {
      test(`${group.role} ${route}`, async ({ open }) => {
        const s = await open(group.role, rec)
        const { page } = s
        // Prove the run is at the requested screen size (a lost setting would silently test a desktop).
        expect(page.viewportSize()?.width).toBe(viewportFromEnv().width)
        await goto(page, route)
        await expect.soft(page).not.toHaveURL(/\/auth/)
        const o = await measureOverflow(page)
        await rec.snap(page, `${viewportFromEnv().width}-${group.role}-${slug(route)}`)
        expect.soft(o.scrollWidth, `${route} scrolls sideways (${o.scrollWidth}px in a ${o.viewport}px screen). Sticking out: ${o.offenders.join(' | ')}`).toBeLessThanOrEqual(o.viewport + 1)
        expect.soft(o.offenders, `${route} has elements wider than the screen`).toEqual([])
      })
    }
  }

  test('public pages fit the screen', async ({ browser }) => {
    const vp = viewportFromEnv()
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, ...(vp.phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) })
    const page = await ctx.newPage()
    for (const route of ['/auth', '/signup', '/verify', '/hi/', '/']) {
      await goto(page, route)
      const o = await measureOverflow(page)
      await rec.snap(page, `${vp.width}-public-${slug(route)}`)
      expect.soft(o.scrollWidth, `${route} scrolls sideways. Sticking out: ${o.offenders.join(' | ')}`).toBeLessThanOrEqual(o.viewport + 1)
      expect.soft(o.offenders, `${route} has elements wider than the screen`).toEqual([])
    }
    await ctx.close()
  })
})
