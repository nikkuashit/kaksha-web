import { test, expect, getRecorder, goto, expectHealthy, heading, text, captureDownload, isoDate, settle } from './helpers'

const rec = getRecorder('06-absence-report')
test.afterEach(() => rec.flush())

test.describe('06 absence report', () => {
  test('report, chronic flag, CSV export, watermark', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/absence')
    await expect.soft(heading(page, /^Absence report$/i)).toBeVisible()
    await expectHealthy(page, 'absence report')

    await rec.step('widen range to a year and apply', async () => {
      await page.locator('#ab-from').fill(isoDate(-365))
      await page.getByRole('button', { name: /^Apply$/ }).click()
      await settle(page)
      await expect.soft(page.getByTestId('absence-summary')).toBeVisible()
      for (const col of ['Student', 'Class', 'Days marked', 'Days absent', 'Attendance', 'Longest streak']) {
        await expect.soft(page.getByRole('columnheader', { name: new RegExp(col, 'i') }).first(), `column ${col}`).toBeVisible()
      }
      await expect.soft(page.getByText(/A student is chronic when absent on/i)).toBeVisible()
    })
    await rec.snap(page, 'report')

    await rec.step('school chronic-absence setting card (admin)', async () => {
      await expect.soft(text(page, /School setting: when is a student chronically absent/i)).toBeVisible()
      await expect.soft(page.locator('#set-pct')).toBeVisible()
    })

    await rec.step('chronic students only', async () => {
      await page.getByLabel(/Chronic students only/i).check()
      await page.getByRole('button', { name: /^Apply$/ }).click()
      await settle(page)
      const rows = await page.locator('tbody tr').count()
      const none = await page.getByText(/No students match/i).count()
      const chronicCount = await page.getByTestId('absence-summary').innerText()
      rec.add({ kind: 'note', test: 'chronic', role: 'admin', page: page.url(), message: `chronic-only rows=${rows} empty=${none} summary=${chronicCount.replace(/\s+/g, ' ')}` })
      if (none === 0 && rows > 0) {
        await expect.soft(page.getByText(/Chronic absence/i).first(), 'chronic flag on rows').toBeVisible()
      }
    })
    await rec.snap(page, 'chronic-only')

    await rec.step('export CSV triggers a download (or is queued)', async () => {
      await page.getByLabel(/Chronic students only/i).uncheck()
      await page.getByRole('button', { name: /^Apply$/ }).click()
      await settle(page)
      const btn = page.getByRole('button', { name: /^CSV$/ })
      if (await btn.isDisabled()) {
        rec.add({ kind: 'note', test: 'csv', role: 'admin', page: page.url(), message: 'CSV button disabled: report has no rows' })
        return
      }
      const dl = await captureDownload(page, rec, 'absence', () => btn.click())
      if (dl) {
        expect.soft(dl.filename, 'csv filename').toMatch(/\.csv$/i)
      } else {
        const queued = await page.locator('[data-sonner-toast]').filter({ hasText: /queued|ready|failed/i }).allInnerTexts()
        rec.add({ kind: 'note', test: 'csv', role: 'admin', page: page.url(), message: `no download event; toasts: ${queued.join(' | ')}` })
        expect.soft(false, 'CSV export did not download (see toasts in issues.json)').toBe(true)
      }
    })
    await rec.snap(page, 'after-csv')

    await rec.step('watermark checkbox reveals text input', async () => {
      const wm = page.getByLabel(/Watermark on PDF/i)
      await wm.check()
      const input = page.getByLabel(/Watermark text/i)
      await expect.soft(input).toBeVisible()
      await expect.soft(input).toHaveValue('CONFIDENTIAL')
      await input.fill('E2E TEST')
      await rec.snap(page, 'watermark')
      const dl = await captureDownload(page, rec, 'absence-wm', () => page.getByRole('button', { name: /^PDF$/ }).click())
      if (dl) expect.soft(dl.filename).toMatch(/\.pdf$/i)
      await wm.uncheck()
      await expect.soft(page.getByLabel(/Watermark text/i)).toHaveCount(0)
    })
    await rec.snap(page, 'final')
  })

  test('student page chronic flag chip appears only for chronic students', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/reports/absence')
    await page.locator('#ab-from').fill(isoDate(-365))
    await page.getByLabel(/Chronic students only/i).check()
    await page.getByRole('button', { name: /^Apply$/ }).click()
    await settle(page)
    const link = page.locator('tbody tr a').first()
    if ((await link.count()) === 0) {
      rec.add({ kind: 'note', test: 'chip', role: 'admin', page: page.url(), message: 'no chronic student rows (or rows are not links); chip not checked' })
      await rec.snap(page, 'no-chronic-rows')
      return
    }
    await link.click()
    await settle(page)
    await expect.soft(page.getByText(/Chronic absence: \d+ of \d+ days absent/i).first()).toBeVisible()
    await rec.snap(page, 'student-chronic-chip')
  })
})
