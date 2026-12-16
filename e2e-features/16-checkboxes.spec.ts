/**
 * Checkbox audit: on every admin route (and inside the dialogs its Add/New/Edit buttons open),
 * click every visible, enabled checkbox / switch with a REAL mouse click and verify its state flips.
 * A control that does not flip, or whose click is intercepted by another element, is recorded in
 * issues.json (kind 'checkbox-stuck' / 'checkbox-blocked') with a label, DOM path and a screenshot
 * with the control outlined in red. Every control is clicked back so no data is changed by the audit
 * (controls that save immediately will still fire their API call twice: check the net log in issues.json).
 */
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'
import type { Locator, Page } from '@playwright/test'
import { test, expect, getRecorder, goto, SHOTS_DIR } from './helpers'

const rec = getRecorder('16-checkboxes')
test.afterEach(() => rec.flush())

const here = path.dirname(fileURLToPath(import.meta.url))
const navSrc = fs.readFileSync(path.join(here, '../src/components/layouts/admin/adminNav.ts'), 'utf8')
const navRoutes: string[] = []
for (const m of navSrc.matchAll(/\bitem\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'(\/admin[^']*)'/g)) navRoutes.push(m[3])
const routes = [...new Set([...navRoutes, '/admin/certificates/register', '/admin/certificates/udise'])].filter(
  (r) => r !== '/admin/organizations' && r !== '/admin/pricing',
)

const CONTROL = 'input[type="checkbox"], [role="checkbox"], [role="switch"]'
const OPENERS = /^\s*(\+\s*)?(add|new|create|issue|import|upload|assign|edit|schedule|compose|record|apply|invite|generate)\b/i
const slug = (r: string) => r.replace(/^\//, '').replace(/[^\w]+/g, '_') || 'root'
const MAX_PER_SCOPE = 25

async function describe(el: Locator): Promise<string> {
  return el
    .evaluate((n) => {
      const e = n as HTMLElement
      const lab =
        (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.textContent) ||
        e.closest('label')?.textContent ||
        e.getAttribute('aria-label') ||
        e.parentElement?.textContent ||
        ''
      const parts: string[] = []
      let cur: HTMLElement | null = e
      for (let i = 0; i < 4 && cur; i++) {
        parts.unshift(cur.tagName.toLowerCase() + (cur.id ? `#${cur.id}` : '') + (cur.getAttribute('name') ? `[name=${cur.getAttribute('name')}]` : ''))
        cur = cur.parentElement
      }
      return `"${lab.trim().replace(/\s+/g, ' ').slice(0, 60)}" ${parts.join(' > ')}`
    })
    .catch(() => '(detached)')
}

async function stateOf(el: Locator): Promise<string> {
  return el
    .evaluate((n) => {
      const e = n as HTMLElement
      if (e instanceof HTMLInputElement) return String(e.checked)
      return e.getAttribute('aria-checked') ?? e.getAttribute('data-state') ?? '?'
    })
    .catch(() => 'gone')
}

async function outline(el: Locator, on: boolean) {
  await el
    .evaluate((n, v) => {
      const e = n as HTMLElement
      e.style.outline = v ? '3px solid red' : ''
      e.style.outlineOffset = v ? '2px' : ''
    }, on)
    .catch(() => undefined)
}

/** Audit every control currently visible inside `scope`. Returns how many were checked. */
async function auditScope(page: Page, scope: Locator, where: string, tag: string): Promise<number> {
  const all = scope.locator(CONTROL)
  const total = await all.count()
  let checked = 0
  for (let i = 0; i < Math.min(total, MAX_PER_SCOPE); i++) {
    const el = all.nth(i)
    if (!(await el.isVisible().catch(() => false))) continue
    if (!(await el.isEnabled().catch(() => false))) continue
    const label = await describe(el)
    const before = await stateOf(el)
    checked++
    try {
      await el.scrollIntoViewIfNeeded({ timeout: 2000 })
      await el.click({ timeout: 4000 })
    } catch (e) {
      const msg = String((e as Error).message).split('\n').slice(0, 3).join(' | ')
      rec.add({ kind: 'checkbox-blocked', test: where, role: 'admin', page: page.url(), message: `${label} :: ${msg}` })
      await outline(el, true)
      await page.screenshot({ path: path.join(SHOTS_DIR, '16-checkboxes', `blocked-${tag}-${i}.png`) }).catch(() => undefined)
      await outline(el, false)
      continue
    }
    await page.waitForTimeout(250)
    const after = await stateOf(el)
    if (after === before) {
      rec.add({ kind: 'checkbox-stuck', test: where, role: 'admin', page: page.url(), message: `${label} stayed ${before} after a click` })
      await outline(el, true)
      await page.screenshot({ path: path.join(SHOTS_DIR, '16-checkboxes', `stuck-${tag}-${i}.png`) }).catch(() => undefined)
      await outline(el, false)
    } else {
      // also verify clicking the visible label text toggles it back (label association)
      const labelClickable = await el
        .evaluate((n) => {
          const e = n as HTMLElement
          return !!(e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)))
        })
        .catch(() => false)
      if (labelClickable) {
        const lab = el.locator('xpath=ancestor-or-self::*[self::label][1] | xpath=//label[@for="' + (await el.getAttribute('id').catch(() => '')) + '"]').first()
        if ((await lab.count().catch(() => 0)) > 0 && (await lab.isVisible().catch(() => false))) {
          const mid = await stateOf(el)
          await lab.click({ position: { x: 3, y: 3 }, timeout: 3000 }).catch(() => undefined)
          await page.waitForTimeout(200)
          if ((await stateOf(el)) === mid) {
            rec.add({ kind: 'checkbox-label-dead', test: where, role: 'admin', page: page.url(), message: `${label}: clicking the label text does not toggle it` })
          } else {
            await lab.click({ position: { x: 3, y: 3 }, timeout: 3000 }).catch(() => undefined) // back to 'after'
          }
        }
      }
      // restore the original state
      if ((await stateOf(el)) !== before) await el.click({ timeout: 3000 }).catch(() => undefined)
      await page.waitForTimeout(150)
    }
  }
  return checked
}

test.describe('16 checkbox audit: admin routes', () => {
  for (const route of routes) {
    test(`checkboxes on ${route}`, async ({ open }) => {
      test.setTimeout(150_000)
      const { page } = await open('admin', rec)
      fs.mkdirSync(path.join(SHOTS_DIR, '16-checkboxes'), { recursive: true })
      await goto(page, route)
      await page.waitForTimeout(800)
      const main = page.locator('main').first()
      const scope = (await main.count()) ? main : page.locator('body')

      let n = await auditScope(page, scope, `${route} (page)`, slug(route))

      // Open each dialog trigger once and audit the controls inside it.
      const buttons = scope.getByRole('button', { name: OPENERS })
      const count = Math.min(await buttons.count(), 6)
      for (let b = 0; b < count; b++) {
        const btn = buttons.nth(b)
        if (!(await btn.isVisible().catch(() => false)) || !(await btn.isEnabled().catch(() => false))) continue
        const name = ((await btn.innerText().catch(() => '')) || `button${b}`).trim().slice(0, 30)
        const startUrl = page.url()
        await btn.click({ timeout: 3000 }).catch(() => undefined)
        await page.waitForTimeout(600)
        if (page.url() !== startUrl) {
          await goto(page, route)
          continue
        }
        const dlg = page.locator('[role="dialog"], [aria-modal="true"]').last()
        if ((await dlg.count()) && (await dlg.isVisible().catch(() => false))) {
          n += await auditScope(page, dlg, `${route} (dialog: ${name})`, `${slug(route)}-dlg${b}`)
          await page.keyboard.press('Escape')
          await page.waitForTimeout(300)
          if (await dlg.isVisible().catch(() => false)) {
            await dlg.getByRole('button', { name: /cancel|close/i }).first().click({ timeout: 2000 }).catch(() => undefined)
          }
        }
      }
      rec.add({ kind: 'note', test: route, role: 'admin', page: page.url(), message: `${n} checkbox/switch controls exercised` })
      expect.soft(true).toBe(true)
    })
  }
})

/** Student detail pages that carry checkboxes (health, behaviour) and the other portals. */
test('checkboxes: portals and detail pages', async ({ open }) => {
  test.setTimeout(150_000)
  const { page } = await open('admin', rec)
  fs.mkdirSync(path.join(SHOTS_DIR, '16-checkboxes'), { recursive: true })
  for (const route of ['/admin/behaviour', '/admin/nurse', '/admin/onboarding', '/admin/houses', '/admin/scholarships']) {
    await goto(page, route)
    await page.waitForTimeout(600)
    await auditScope(page, page.locator('body'), `${route} (body)`, `x-${slug(route)}`)
  }
})
