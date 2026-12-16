import { test, expect, getRecorder, goto, expectHealthy, heading, ensureAuth } from './helpers'

/**
 * Dynamic subscription pricing (modules x notification plan x students).
 *
 * - School admin (e2e_admin): Settings > "Your plan" card. Always runs.
 * - Platform admin (e2e_super, NOT created by any seed): /admin/pricing and the organization
 *   "Pricing & Features" modal. These tests skip with a message when that login fails.
 * Billing is not enforced, so every screen must say it is not active and amount payable is 0.
 */
const rec = getRecorder('22-pricing')
test.afterEach(() => rec.flush())

let superSkip = ''
test.beforeAll(async () => {
  try {
    await ensureAuth('superAdmin')
  } catch (e) {
    superSkip = `Platform admin e2e_super is missing or cannot log in: create a super_admin user e2e_super with password E2E_PASSWORD. ${String(e).split('\n')[0]}`
  }
})

test.describe('22 pricing: school admin', () => {
  test('Settings shows "Your plan" with students, modules, usage bars and a not-active billing notice', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    await expectHealthy(page, 'settings')
    const card = page.getByTestId('your-plan-card')
    await expect.soft(heading(page, /^Your plan$/i)).toBeVisible()
    await expect(card).toBeVisible()
    await rec.snap(page, 'your-plan')

    await rec.step('students, plan and modules are listed', async () => {
      await expect.soft(card.getByTestId('plan-students')).toHaveText(/^\d+$/)
      await expect.soft(card.getByTestId('plan-tier')).toBeVisible()
      await expect.soft(card.getByTestId('plan-modules').or(card.getByText(/Only the core features/))).toBeVisible()
    })

    await rec.step('usage against the allowance has a progress bar per paid channel', async () => {
      await expect.soft(card.getByRole('progressbar')).toHaveCount(3)
      for (const name of [/^WhatsApp:/, /^SMS:/, /^Voice calls:/]) {
        await expect.soft(card.getByRole('progressbar', { name })).toBeVisible()
      }
    })

    await rec.step('estimated charges are labelled "billing is not active yet" and nothing is payable', async () => {
      await expect.soft(card.getByText(/Billing is not active yet/i)).toBeVisible()
      await expect.soft(card.getByTestId('quote-payable')).toHaveText(/^₹0(\.00)?$/)
      await expect.soft(card.getByTestId('quote-total')).toHaveText(/^₹/)
    })
  })

  test('a school admin sees only a notice at /admin/pricing and no price editor', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/pricing')
    await expect.soft(heading(page, /^Pricing$/i)).toBeVisible()
    await expect.soft(page.getByText(/Only a platform administrator can view or change prices/i)).toBeVisible()
    await expect.soft(page.getByLabel('Base price per student per month')).toHaveCount(0)
    await expect.soft(page.getByRole('link', { name: /^Pricing$/ })).toHaveCount(0) // not in the school admin nav
  })
})

test.describe('22 pricing: platform admin', () => {
  test.beforeEach(() => {
    test.skip(superSkip !== '', superSkip)
  })

  test('/admin/pricing: prices load, an invalid value is refused, the calculator itemises a quote', async ({ open }) => {
    const s = await open('superAdmin', rec)
    const { page } = s
    await goto(page, '/admin/pricing')
    await expectHealthy(page, 'pricing')
    await expect.soft(heading(page, /^Pricing$/i)).toBeVisible()
    await rec.snap(page, 'pricing-admin')

    await rec.step('base price, modules and notification plans are editable tables', async () => {
      await expect.soft(page.getByLabel('Base price per student per month')).toBeEditable()
      await expect.soft(page.getByRole('table', { name: /Price of each add-on module/i })).toBeVisible()
      await expect.soft(page.getByRole('table', { name: /Notification plans/i })).toBeVisible()
    })

    await rec.step('a negative price shows a message and Save stays disabled', async () => {
      const base = page.getByLabel('Base price per student per month')
      const original = await base.inputValue()
      await base.fill('-5')
      await expect.soft(page.getByText('Cannot be negative.')).toBeVisible()
      await expect.soft(page.getByRole('button', { name: 'Save changes' }).first()).toBeDisabled()
      await base.fill(original) // leave the real prices untouched
    })

    await rec.step('the calculator shows an itemised quote with nothing payable', async () => {
      const calc = page.getByRole('region', { name: /price calculator/i })
      await expect.soft(calc.getByTestId('quote-breakdown')).toBeVisible()
      await expect.soft(calc.getByTestId('quote-payable')).toHaveText(/^₹0(\.00)?$/)
      await calc.getByLabel('Number of students', { exact: true }).last().fill('250')
      await expect.soft(calc.getByTestId('quote-total')).toHaveText(/^₹/)
    })
  })

  test('organization "Pricing & Features" modal itemises the quote and has notification switches', async ({ open }) => {
    const s = await open('superAdmin', rec)
    const { page } = s
    await goto(page, '/admin/organizations')
    await expectHealthy(page, 'organizations')
    await page.getByRole('button', { name: /Pricing & Features/ }).first().click()
    const dialog = page.getByRole('dialog')
    await expect.soft(dialog.getByTestId('quote-breakdown')).toBeVisible()
    await expect.soft(dialog.getByLabel('Notification plan')).toBeVisible()
    await expect.soft(dialog.getByLabel('Special price per student (optional)')).toBeVisible()
    for (const name of ['Notifications', 'WhatsApp', 'SMS', 'Voice calls']) {
      await expect.soft(dialog.getByRole('checkbox', { name, exact: true }), name).toBeVisible()
    }
    await rec.snap(page, 'org-pricing-modal')
  })
})
