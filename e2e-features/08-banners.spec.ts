import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, RUN_ID, settle } from './helpers'
import type { Page } from '@playwright/test'

const rec = getRecorder('08-banners')
test.afterEach(() => rec.flush())

const INFO = `E2E info banner ${RUN_ID}`
const CRIT = `E2E critical banner ${RUN_ID}`

const stack = (page: Page) => page.getByTestId('system-banners')
const row = (page: Page, msg: string) => stack(page).locator('[role="status"], [role="alert"]').filter({ hasText: msg }).first()

test.describe.configure({ mode: 'default' })

test.describe('08 banners', () => {
  test('admin creates info and critical banners', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/banners')
    await expect.soft(heading(page, /^Notice banners$/i)).toBeVisible()
    await expectHealthy(page, 'banner manager')
    await rec.snap(page, 'manager-initial')

    for (const [msg, level] of [[INFO, 'Information'], [CRIT, 'Critical']] as const) {
      await rec.step(`create ${level} banner`, async () => {
        await page.locator('#bn-msg').fill(msg)
        await page.locator('#bn-level').selectOption({ label: level })
        if (level === 'Critical') {
          await expect.soft(text(page, /Critical notices cannot be dismissed/i)).toBeVisible()
          await rec.snap(page, 'critical-form')
        }
        await page.getByRole('button', { name: /^Add banner$/ }).click()
        await expect.soft(toast(page, /Banner saved/i)).toBeVisible()
        await expect.soft(page.getByRole('list').getByText(msg).first()).toBeVisible()
      })
    }
    await rec.snap(page, 'manager-after-create')
  })

  test('banners appear for e2e_admin; critical cannot be dismissed', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin')
    await expect.soft(row(page, INFO), 'info banner').toBeVisible()
    await expect.soft(row(page, CRIT), 'critical banner').toBeVisible()
    await expect.soft(row(page, INFO).getByRole('button', { name: /Dismiss notice/i })).toHaveCount(1)
    await expect.soft(row(page, CRIT).getByRole('button', { name: /Dismiss notice/i })).toHaveCount(0)
    await expect.soft(stack(page).getByRole('alert').filter({ hasText: CRIT })).toBeVisible()
    await rec.snap(page, 'admin-sees-banners')
  })

  test('banners appear for demo_parent; info dismissible, critical not', async ({ open }) => {
    const s = await open('parent', rec)
    const { page } = s
    await goto(page, '/parent')
    await expect.soft(row(page, INFO), 'info banner for parent').toBeVisible()
    await expect.soft(row(page, CRIT), 'critical banner for parent').toBeVisible()
    await expect.soft(row(page, CRIT).getByRole('button', { name: /Dismiss notice/i })).toHaveCount(0)
    await rec.snap(page, 'parent-sees-banners')
    await rec.step('dismiss info banner and it stays dismissed', async () => {
      await row(page, INFO).getByRole('button', { name: /Dismiss notice/i }).click()
      await expect.soft(stack(page).getByText(INFO)).toHaveCount(0)
      await page.reload()
      await settle(page)
      await expect.soft(stack(page).getByText(INFO)).toHaveCount(0)
      await expect.soft(row(page, CRIT)).toBeVisible()
    })
    await rec.snap(page, 'parent-after-dismiss')
  })

  test('admin removes the banners', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/banners')
    for (const msg of [INFO, CRIT]) {
      await rec.step(`delete ${msg}`, async () => {
        const btn = page.getByRole('button', { name: `Delete ${msg}` })
        if (await btn.count()) await btn.first().click()
        await expect.soft(page.getByRole('button', { name: `Delete ${msg}` })).toHaveCount(0)
      })
    }
    await rec.snap(page, 'manager-after-delete')
  })
})
