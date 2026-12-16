import type { Page } from '@playwright/test'
import { test, expect, getRecorder, goto, expectHealthy, heading, toast, API_URL, ORG_SLUG } from './helpers'

const rec = getRecorder('21-school-theme')
test.afterEach(() => rec.flush())

const BLUE = '#1d4ed8'
const BLUE_RGB = 'rgb(29, 78, 216)'
const DEFAULT_HEX = '#1e3a8a'
const DEFAULT_RGB = 'rgb(30, 58, 138)' // Kaksha navy, #1e3a8a
const TEAL_RGB = 'rgb(15, 118, 110)'

/** Computed background colour of the active sidebar item (a primary-coloured control). */
const activeNavColour = (page: Page) =>
  page.locator('aside a[aria-current="page"].bg-primary').first().evaluate((el) => getComputedStyle(el).backgroundColor)

const schoolPrimaryVar = (page: Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue('--school-primary'))

test.describe('21 school theme colour', () => {
  test('pick a swatch, save, it themes the app and survives a reload; light colours are refused; reset', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    await expect.soft(heading(page, /^Theme colour$/i)).toBeVisible()
    await expectHealthy(page, 'settings')
    await rec.snap(page, 'theme-card')

    const section = page.getByTestId('theme-color-section')
    const hex = section.getByLabel('Colour code')

    try {
      await rec.step('start from the default colour (reset first if a previous run left a colour)', async () => {
        const reset = section.getByRole('button', { name: 'Reset to default' })
        await expect(reset).toBeVisible()
        if (await reset.isEnabled()) {
          await reset.click()
          await section.getByRole('button', { name: 'Save' }).click()
          await expect.soft(toast(page, /reset to the default/i)).toBeVisible()
        }
        // Default state, however the page expresses it: nothing saved (no --school-primary on <html>,
        // no cached theme), the editor on the Kaksha navy, "Reset to default" disabled (nothing to reset),
        // the "using the default" hint shown, and the primary-coloured sidebar item in navy.
        await expect(reset).toBeDisabled()
        await expect(hex).toHaveValue(DEFAULT_HEX)
        await expect(section.getByText(/Using the default Kaksha colour/i)).toBeVisible()
        await expect.poll(() => schoolPrimaryVar(page), { message: 'the --school-primary variable on <html> is unset in the default state' }).toBe('')
        await expect(page.locator('aside a[aria-current="page"].bg-primary').first()).toBeVisible()
        try {
          await expect.poll(() => activeNavColour(page), { timeout: 10_000, message: 'the active sidebar item is the default navy' }).toBe(DEFAULT_RGB)
        } catch (e) {
          // Say exactly what the browser computed, so a CI-only difference is diagnosable from the annotation.
          const facts = await page.evaluate(() => {
            const el = document.querySelector('aside a[aria-current="page"].bg-primary') as HTMLElement | null
            const root = getComputedStyle(document.documentElement)
            return JSON.stringify({
              asides: document.querySelectorAll('aside').length,
              activeLinks: document.querySelectorAll('aside a[aria-current="page"]').length,
              className: el?.className.slice(0, 160),
              bg: el ? getComputedStyle(el).backgroundColor : null,
              fg: el ? getComputedStyle(el).color : null,
              brand: root.getPropertyValue('--brand-primary'),
              colorPrimary: root.getPropertyValue('--color-primary'),
              schoolPrimary: root.getPropertyValue('--school-primary'),
              url: location.pathname,
            })
          })
          throw new Error(`${(e as Error).message} FACTS ${facts}`)
        }
      })

      await rec.step('picking a swatch updates the live previews and the code, but not the app yet', async () => {
        await section.getByRole('button', { name: /^Blue \(#1D4ED8\)/ }).click()
        await expect.soft(section.getByRole('button', { name: /^Blue/ })).toHaveAttribute('aria-pressed', 'true')
        await expect.soft(hex).toHaveValue(BLUE)
        await expect.soft(section.getByTestId('theme-preview-idcard-header')).toHaveCSS('background-color', BLUE_RGB)
        await expect.soft(section.getByTestId('theme-preview-button')).toHaveCSS('background-color', BLUE_RGB)
        await expect.soft(section.getByTestId('theme-preview-sidebar-active')).toHaveCSS('background-color', BLUE_RGB)
        await expect.soft(section.getByTestId('theme-preview-certificate')).toHaveCSS('border-top-color', BLUE_RGB)
        expect.soft(await activeNavColour(page), 'not applied before Save').toBe(DEFAULT_RGB)
      })
      await rec.snap(page, 'swatch-picked')

      await rec.step('a too-light colour is refused with a friendly message and cannot be saved', async () => {
        await hex.fill('#fafafa')
        await expect.soft(section.getByRole('alert')).toContainText(/too light for text on it/i)
        await expect.soft(section.getByRole('button', { name: 'Save' })).toBeDisabled()
        // the previews keep the last good colour
        await expect.soft(section.getByTestId('theme-preview-button')).toHaveCSS('background-color', BLUE_RGB)
      })
      await rec.snap(page, 'too-light-refused')

      await rec.step('type a good code, save, and the whole app takes the colour at once', async () => {
        await hex.fill('#0f766e')
        await expect.soft(section.getByRole('alert')).toHaveCount(0)
        await expect.soft(section.getByRole('button', { name: /^Teal/ })).toHaveAttribute('aria-pressed', 'true')
        await section.getByRole('button', { name: /^Blue/ }).click()
        await section.getByRole('button', { name: 'Save' }).click()
        await expect.soft(toast(page, /Theme colour saved/i)).toBeVisible()
        await expect.poll(() => activeNavColour(page)).toBe(BLUE_RGB)
        expect.soft(await schoolPrimaryVar(page)).toBe(BLUE)
        await expect.soft(section.getByRole('button', { name: 'Save' })).toHaveCount(0)
      })
      await rec.snap(page, 'saved-blue')

      await rec.step('public branding carries the colour (so the login page is themed before sign-in)', async () => {
        const res = await page.request.get(`${API_URL}/tenants/branding/`, { headers: { 'X-Org-Slug': ORG_SLUG } })
        expect.soft(res.status()).toBe(200)
        const body = (await res.json()) as { organization?: { theme_color?: string | null; theme_foreground?: string | null } }
        expect.soft(body.organization?.theme_color).toBe(BLUE)
        expect.soft(body.organization?.theme_foreground).toBe('#ffffff')
      })

      await rec.step('the colour persists after a reload (and is cached for first paint)', async () => {
        await page.reload()
        await expect.soft(heading(page, /^Theme colour$/i)).toBeVisible()
        await expect.poll(() => activeNavColour(page)).toBe(BLUE_RGB)
        expect.soft(await schoolPrimaryVar(page)).toBe(BLUE)
        await expect.soft(page.getByTestId('theme-color-section').getByLabel('Colour code')).toHaveValue(BLUE)
        const cached = await page.evaluate(() => localStorage.getItem('kaksha.schoolTheme'))
        expect.soft(cached).toContain(BLUE)
      })
      await rec.snap(page, 'after-reload')
    } finally {
      await rec.step('clean up: reset to the default colour', async () => {
        const reset = section.getByRole('button', { name: 'Reset to default' })
        if (await reset.isEnabled()) {
          await reset.click()
          await section.getByRole('button', { name: 'Save' }).click()
          await expect.soft(toast(page, /reset to the default/i)).toBeVisible()
        }
        await expect.poll(() => activeNavColour(page)).toBe(DEFAULT_RGB)
        expect.soft(await schoolPrimaryVar(page)).toBe('')
        expect.soft(await page.evaluate(() => localStorage.getItem('kaksha.schoolTheme'))).toBeNull()
      })
      await rec.snap(page, 'reset-to-default')
    }
  })

  test('the colour also reaches the login page', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    const section = page.getByTestId('theme-color-section')
    try {
      await rec.step('save teal', async () => {
        await section.getByRole('button', { name: /^Teal/ }).click()
        await section.getByRole('button', { name: 'Save' }).click()
        await expect.soft(toast(page, /Theme colour saved/i)).toBeVisible()
      })
      await rec.step('a signed-out visitor sees the sign-in button in the school colour', async () => {
        const visitor = await page.context().browser()!.newContext({ baseURL: page.url().split('/admin')[0] })
        try {
          const login = await visitor.newPage()
          await login.route(/.*/, async (route) => {
            const headers = route.request().headers()
            if (route.request().url().startsWith(new URL(API_URL).origin) && !headers['x-org-slug']) headers['x-org-slug'] = ORG_SLUG
            await route.continue({ headers })
          })
          await login.goto('/auth')
          const submit = login.locator('button[type="submit"]').first()
          await expect.poll(() => submit.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(TEAL_RGB)
          await rec.snap(login, 'login-themed')
        } finally {
          await visitor.close()
        }
      })
    } finally {
      await rec.step('clean up: reset to the default colour', async () => {
        await goto(page, '/admin/settings')
        const reset = section.getByRole('button', { name: 'Reset to default' })
        if (await reset.isEnabled()) {
          await reset.click()
          await section.getByRole('button', { name: 'Save' }).click()
          await expect.soft(toast(page, /reset to the default/i)).toBeVisible()
        }
      })
    }
  })
})
