import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, captureDownload, RUN_ID, settle } from './helpers'

const rec = getRecorder('07-custom-lists')
test.afterEach(() => rec.flush())

const NAME = `E2E students list ${RUN_ID}`

test.describe('07 custom lists and report queue', () => {
  test('build, preview, save, run, export', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/custom-lists')
    await expect.soft(heading(page, /^Custom lists$/i)).toBeVisible()
    await expectHealthy(page, 'custom lists')
    await rec.snap(page, 'builder-initial')

    await rec.step('choose Students entity and three columns', async () => {
      const sel = page.locator('#cl-entity')
      await expect(sel.locator('option').first()).toBeAttached()
      const opts = await sel.locator('option').allTextContents()
      const students = opts.find((o) => /student/i.test(o))
      rec.add({ kind: 'note', test: 'entities', role: 'admin', page: page.url(), message: `entities: ${opts.join(', ')}` })
      if (students) await sel.selectOption({ label: students })
      const cols = page.locator('fieldset').filter({ has: page.getByText(/^Columns$/) }).locator('input[type="checkbox"]')
      const n = await cols.count()
      expect.soft(n, 'column checkboxes').toBeGreaterThan(0)
      for (let i = 0; i < Math.min(3, n); i++) await cols.nth(i).check()
    })

    await rec.step('preview rows', async () => {
      await page.getByRole('button', { name: /^Show list$/ }).click()
      const preview = page.getByRole('region', { name: /^Preview$/ })
      await expect.soft(preview).toBeVisible()
      await expect.soft(preview.getByText(/\d+ rows?/i)).toBeVisible()
    })
    await rec.snap(page, 'preview')

    await rec.step('save list', async () => {
      await page.locator('#cl-name').fill(NAME)
      await page.getByRole('button', { name: /^Save list$/ }).click()
      await expect.soft(toast(page, /List saved/i)).toBeVisible()
      await expect.soft(page.getByRole('complementary', { name: /Saved lists/i }).getByText(NAME)).toBeVisible()
    })
    await rec.snap(page, 'saved')

    await rec.step('load the saved list and run it again', async () => {
      await page.getByRole('complementary', { name: /Saved lists/i }).getByRole('button', { name: new RegExp(NAME) }).first().click()
      await expect.soft(page.locator('#cl-name')).toHaveValue(NAME)
      await expect.soft(page.getByRole('button', { name: /^Update list$/ })).toBeVisible()
      await page.getByRole('button', { name: /^Show list$/ }).click()
      await expect.soft(page.getByRole('region', { name: /^Preview$/ })).toBeVisible()
    })
    await rec.snap(page, 'run-saved')

    await rec.step('export CSV', async () => {
      const dl = await captureDownload(page, rec, 'custom-list', () => page.getByRole('button', { name: /^CSV$/ }).click())
      if (dl) expect.soft(dl.filename).toMatch(/\.csv$/i)
      else {
        const t = await page.locator('[data-sonner-toast]').allInnerTexts()
        rec.add({ kind: 'note', test: 'export', role: 'admin', page: page.url(), message: `no download; toasts: ${t.join(' | ')}` })
        expect.soft(toast(page, /queued/i), 'either a download or a queued notice').toBeVisible()
      }
    })
    await rec.snap(page, 'exported')
  })

  test('report queue page and header indicator', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/queue')
    await expect.soft(heading(page, /^Report queue$/i)).toBeVisible()
    await expectHealthy(page, 'report queue')
    await expect.soft(page.locator('header').getByRole('link', { name: /Report queue|exports? in progress/i }).first(), 'header indicator').toBeVisible()
    const rows = await page.locator('tbody tr').count()
    if (rows > 0) {
      for (const col of ['Report', 'Status', 'Requested', 'Rows']) {
        await expect.soft(page.getByRole('columnheader', { name: new RegExp(col, 'i') }).first()).toBeVisible()
      }
    } else {
      await expect.soft(text(page, /You have no exports yet/i)).toBeVisible()
    }
    await rec.snap(page, 'queue')
    await rec.step('indicator link navigates', async () => {
      await goto(page, '/admin')
      await page.locator('header').getByRole('link', { name: /Report queue|exports? in progress/i }).first().click()
      await expect.soft(page).toHaveURL(/\/admin\/reports\/queue/)
    })
    await rec.step('cleanup saved list', async () => {
      await goto(page, '/admin/reports/custom-lists')
      const del = page.getByRole('button', { name: `Delete ${NAME}` })
      if (await del.count()) {
        await del.click()
        await expect.soft(toast(page, /List deleted/i)).toBeVisible()
      }
    })
    await rec.snap(page, 'queue-final')
  })
})
