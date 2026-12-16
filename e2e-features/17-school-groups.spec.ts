import { test, expect, getRecorder, goto, expectHealthy, heading, text, ensureAuth, API_URL, RUN_ID, settle, type RoleKey } from './helpers'

/**
 * School groups (chains): group dashboard, open a school + banner + back,
 * add-school wizard, viewer read-only.
 *
 * Needs two users that no seed creates: e2e_owner (group owner) and e2e_viewer
 * (group viewer) of one group with at least one school (see README). When login
 * fails the whole spec is skipped with a clear message.
 */
const rec = getRecorder('17-school-groups')
test.afterEach(() => rec.flush())

let skipReason = ''
test.beforeAll(async () => {
  for (const role of ['groupOwner', 'groupViewer'] as RoleKey[]) {
    try {
      await ensureAuth(role)
    } catch (e) {
      skipReason = `Group users are missing or cannot log in (${role}): create e2e_owner / e2e_viewer as owner / viewer of a school group, password E2E_PASSWORD. ${String(e).split('\n')[0]}`
      return
    }
  }
})
test.beforeEach(() => {
  test.skip(skipReason !== '', skipReason)
})

test.describe('17 school groups', () => {
  test('owner: group dashboard shows totals, schools, tabs', async ({ open }) => {
    const s = await open('groupOwner', rec)
    const { page } = s
    await goto(page, '/group')
    await expectHealthy(page, 'group dashboard')
    await expect.soft(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const t of ['Overview', 'Billing', 'Reports']) {
      await expect.soft(page.getByRole('tab', { name: t, exact: true }), `tab ${t}`).toBeVisible()
    }
    await rec.step('totals and school rows', async () => {
      await expect.soft(page.getByLabel('Group totals')).toBeVisible()
      await expect(page.getByTestId(/school-row-/).first()).toBeVisible()
      await expect.soft(page.getByRole('button', { name: 'Add school' })).toBeVisible()
    })
    await rec.snap(page, 'dashboard')

    await rec.step('sort by students', async () => {
      await page.getByRole('button', { name: /^Students/ }).click()
      await expect.soft(page.getByRole('columnheader', { name: /Students/ })).toHaveAttribute('aria-sort', /ascending|descending/)
    })

    await rec.step('billing tab', async () => {
      await page.getByRole('tab', { name: 'Billing', exact: true }).click()
      await expect.soft(page.getByTestId('billing-total').or(text(page, /no schools to bill|could not load billing/i))).toBeVisible()
    })
    await rec.snap(page, 'billing')

    await rec.step('reports tab: csv download', async () => {
      await page.getByRole('tab', { name: 'Reports', exact: true }).click()
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 60_000 }),
        page.getByRole('button', { name: 'Download Students as CSV' }).click(),
      ])
      expect.soft(download.suggestedFilename()).toMatch(/\.csv$/i)
    })
    await rec.snap(page, 'reports')
  })

  test('owner: open school shows the banner, branding follows, back to group clears it', async ({ open }) => {
    const s = await open('groupOwner', rec)
    const { page } = s
    await goto(page, '/group')
    const firstOpen = page.getByRole('button', { name: /^Open / }).first()
    await expect(firstOpen).toBeVisible()
    const label = (await firstOpen.getAttribute('aria-label')) ?? ''
    const schoolName = label.replace(/^Open /, '')
    await firstOpen.click()
    await page.waitForURL(/\/admin/, { timeout: 15_000 })
    await settle(page)

    await rec.step('banner and switcher', async () => {
      const banner = page.getByTestId('group-acting-banner')
      await expect.soft(banner).toContainText(/Viewing .* as group owner/)
      await expect.soft(banner).toContainText(schoolName)
      await expect.soft(banner).not.toContainText(/Read-only/)
      await expect.soft(page.getByRole('button', { name: 'Switch school' })).toBeVisible()
      await expect.soft(heading(page, schoolName)).toBeVisible() // sidebar title follows the school
      expect(await page.evaluate(() => localStorage.getItem('selected_org_slug'))).toBeTruthy()
    })
    await rec.snap(page, 'acting-in-school')

    await rec.step('switcher offers group overview', async () => {
      await page.getByRole('button', { name: 'Switch school' }).click()
      await expect.soft(page.getByRole('menuitem', { name: 'Group overview' })).toBeVisible()
      await page.keyboard.press('Escape')
    })

    await rec.step('back to group', async () => {
      await page.getByRole('button', { name: 'Back to group' }).click()
      await page.waitForURL(/\/group/, { timeout: 15_000 })
      await settle(page)
      expect(await page.evaluate(() => localStorage.getItem('selected_org_slug'))).toBeNull()
      await expect.soft(page.getByRole('heading', { level: 1 })).toBeVisible()
    })
  })

  test('owner: add school wizard shows one-time credentials', async ({ open }) => {
    const s = await open('groupOwner', rec)
    const { page } = s
    const name = `E2E Group School ${RUN_ID}`
    await goto(page, '/group')
    await page.getByRole('button', { name: 'Add school' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await rec.step('slug is suggested and validated live', async () => {
      await dialog.getByLabel('School name').fill(name)
      await expect.soft(dialog.getByLabel('Web address name')).toHaveValue(`e2e-group-school-${RUN_ID}`)
      await dialog.getByLabel('Web address name').fill('Bad_Slug')
      await expect.soft(dialog.getByText(/Use only small letters/)).toBeVisible()
      await dialog.getByLabel('Web address name').fill(`e2e-group-school-${RUN_ID}`)
      await dialog.getByLabel(/administrator's email/).fill(`e2e-${RUN_ID}@example.com`)
    })

    await rec.step('copy-from checklist', async () => {
      const clone = dialog.getByLabel('Copy setup from')
      if ((await clone.locator('option').count()) > 1) {
        await clone.selectOption({ index: 1 })
        await expect.soft(dialog.getByText(/never copied/)).toBeVisible()
        expect(await dialog.getByRole('checkbox').count()).toBe(8)
      }
    })
    await rec.snap(page, 'wizard-form')

    await rec.step('create and read credentials once', async () => {
      await dialog.getByRole('button', { name: 'Create school' }).click()
      await expect(page.getByRole('heading', { name: /is ready/ })).toBeVisible({ timeout: 30_000 })
      await expect.soft(dialog.getByText(/shown only once/)).toBeVisible()
      await expect.soft(dialog.getByTestId('credential-username')).not.toBeEmpty()
      await expect.soft(dialog.getByTestId('credential-password')).not.toBeEmpty()
      await expect.soft(dialog.getByRole('button', { name: 'Copy Password' })).toBeVisible()
      await rec.snap(page, 'wizard-credentials') // screenshot only; the password is never written to issues.json
      await dialog.getByRole('button', { name: 'I have saved these details' }).click()
      await expect.soft(dialog).toBeHidden()
    })

    await rec.step('new school appears in the table', async () => {
      await goto(page, '/group')
      await expect.soft(page.getByTestId(`school-row-e2e-group-school-${RUN_ID}`)).toBeVisible()
    })
  })

  test('viewer: no Add school, read-only banner, API refuses writes', async ({ open }) => {
    const s = await open('groupViewer', rec)
    const { page } = s
    await goto(page, '/group')
    await expectHealthy(page, 'viewer dashboard')
    await expect.soft(page.getByRole('button', { name: 'Add school' })).toHaveCount(0)
    await expect.soft(text(page, /Viewer \(read-only\)/)).toBeVisible()

    await page.getByRole('button', { name: /^Open / }).first().click()
    await page.waitForURL(/\/admin/, { timeout: 15_000 })
    await settle(page)

    await rec.step('read-only banner', async () => {
      const banner = page.getByTestId('group-acting-banner')
      await expect.soft(banner).toContainText(/as group viewer/)
      await expect.soft(banner).toContainText(/Read-only/)
    })
    await rec.snap(page, 'viewer-in-school')

    await rec.step('a write is refused with 403', async () => {
      s.allowed = [403]
      const { token, slug } = await page.evaluate(() => ({
        token: localStorage.getItem('token'),
        slug: localStorage.getItem('selected_org_slug'),
      }))
      const res = await page.request.post(`${API_URL}/academics/students/`, {
        data: {},
        headers: { Authorization: `Bearer ${token}`, 'X-Org-Slug': slug ?? '' },
      })
      expect.soft(res.status(), 'viewer write status').toBe(403)
      s.expectOpen()
    })

    await rec.step('back to group', async () => {
      await page.getByRole('button', { name: 'Back to group' }).click()
      await page.waitForURL(/\/group/, { timeout: 15_000 })
    })
  })
})
