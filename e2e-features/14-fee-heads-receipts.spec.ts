import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, captureDownload, RUN_ID } from './helpers'

const rec = getRecorder('14-fee-heads-receipts')
test.afterEach(() => rec.flush())

const HEAD = `E2E Head ${RUN_ID}`
const CODE = `E${RUN_ID}`.slice(0, 12)

test.describe('14 fee heads and receipt settings', () => {
  test('fee heads: create, report tab, deactivate', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/fee-heads')
    await expect.soft(heading(page, /^Fee heads$/i)).toBeVisible()
    await expectHealthy(page, 'fee heads')
    await expect.soft(page.getByRole('tab', { name: /^Heads$/ })).toBeVisible()
    await expect.soft(page.getByRole('tab', { name: /Collection by head/i })).toBeVisible()
    await rec.snap(page, 'heads')

    await rec.step('create a head', async () => {
      await page.getByRole('button', { name: /New fee head/i }).click()
      await page.getByLabel('Name', { exact: true }).fill(HEAD)
      await page.getByLabel('Code').fill(CODE)
      await page.getByLabel('Kind').selectOption({ label: 'Uniform' })
      await page.getByLabel(/GST \/ tax %/).fill('5')
      await page.getByLabel('Receipt series').fill('UNI')
      await rec.snap(page, 'head-form')
      await page.getByRole('button', { name: /^Save$/ }).click()
      await expect.soft(page.getByRole('cell', { name: HEAD })).toBeVisible()
    })
    await rec.snap(page, 'head-created')

    await rec.step('collection by head tab', async () => {
      await page.getByRole('tab', { name: /Collection by head/i }).click()
      for (const c of ['Billed', 'Collected', 'Outstanding']) {
        await expect.soft(page.getByRole('columnheader', { name: new RegExp(c, 'i') }).first(), `column ${c}`).toBeVisible()
      }
    })
    await rec.snap(page, 'collection-report')

    await rec.step('deactivate the head', async () => {
      await page.getByRole('tab', { name: /^Heads$/ }).click()
      const row = page.locator('tbody tr').filter({ hasText: HEAD }).first()
      await row.getByRole('button', { name: /^Remove$/ }).click()
      await expect.soft(row.getByRole('button', { name: /^Remove$/ })).toHaveCount(0)
    })
  })

  test('receipt settings: live preview, sample PDF, save', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/receipt-settings')
    await expect.soft(heading(page, /^Receipt format$/i)).toBeVisible()
    await expect.soft(heading(page, /^Preview$/i)).toBeVisible()
    await expectHealthy(page, 'receipt settings')
    await rec.snap(page, 'initial')

    await rec.step('prefix change updates preview number', async () => {
      const prefix = page.getByLabel('Receipt number prefix')
      const original = await prefix.inputValue()
      await prefix.fill('E2E')
      await expect.soft(page.getByTestId('receipt-preview-number')).toContainText('E2E')
      await page.getByLabel('Header text').fill(`E2E Demo Academy\nAffiliation 123 ${RUN_ID}`)
      await expect.soft(text(page, new RegExp(`Affiliation 123 ${RUN_ID}`))).toBeVisible()
      await rec.snap(page, 'preview-updated')
      await prefix.fill(original)
    })
    await rec.step('download sample PDF', async () => {
      const dl = await captureDownload(page, rec, 'receipt', () => page.getByRole('button', { name: /Download sample PDF/i }).click())
      if (dl) expect.soft(dl.filename).toMatch(/\.pdf$/i)
      else expect.soft(false, 'sample receipt PDF did not download').toBe(true)
    })
    await rec.step('reload shows saved values (nothing changed)', async () => {
      await page.reload()
      await expect.soft(heading(page, /^Receipt format$/i)).toBeVisible()
    })
    await rec.snap(page, 'final')
  })
})
