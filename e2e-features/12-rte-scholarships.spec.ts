import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, RUN_ID } from './helpers'

const rec = getRecorder('12-rte-scholarships')
test.afterEach(() => rec.flush())

const SCH = `E2E Scholarship ${RUN_ID}`

test.describe('12 RTE and scholarships', () => {
  test('scholarships page: tabs, create, remove', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/scholarships')
    await expect.soft(heading(page, /Scholarships and RTE/i)).toBeVisible()
    await expectHealthy(page, 'scholarships')
    for (const t of ['Scholarships', 'Awards', 'Report']) {
      await expect.soft(page.getByRole('tab', { name: new RegExp(`^${t}$`) }), `tab ${t}`).toBeVisible()
    }
    await rec.snap(page, 'scholarships-tab')

    await rec.step('create a scholarship', async () => {
      await page.getByRole('button', { name: /New scholarship/i }).click()
      await page.getByLabel('Name', { exact: true }).fill(SCH)
      await page.getByLabel('Sponsor').fill('E2E Trust')
      await page.getByLabel('Value').first().fill('10')
      await rec.snap(page, 'scholarship-form')
      await page.getByRole('button', { name: /^Save$/ }).click()
      await expect.soft(page.getByRole('cell', { name: SCH })).toBeVisible()
    })
    await rec.snap(page, 'scholarship-created')

    await rec.step('Awards tab', async () => {
      await page.getByRole('tab', { name: /^Awards$/ }).click()
      await expect.soft(text(page, /Award to student|No awards yet/i)).toBeVisible()
    })
    await rec.snap(page, 'awards-tab')

    await rec.step('Report tab', async () => {
      await page.getByRole('tab', { name: /^Report$/ }).click()
      await expect.soft(page.getByRole('button', { name: /Export CSV|Download|CSV/i }).first()).toBeVisible()
    })
    await rec.snap(page, 'report-tab')

    await rec.step('remove scholarship', async () => {
      await page.getByRole('tab', { name: /^Scholarships$/ }).click()
      const row = page.locator('tbody tr').filter({ hasText: SCH }).first()
      await row.getByRole('button', { name: /^Remove$/ }).click()
      await expect.soft(row.getByRole('button', { name: /^Remove$/ })).toHaveCount(0)
    })
  })

  test('admission form shows category and RTE fields', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/admissions')
    await expect.soft(heading(page, /Student Admission/i)).toBeVisible()
    await expectHealthy(page, 'admissions')
    // the category fields live on step 2 (Academics) of the admission wizard, not on step 1
    await rec.step('fill step 1 (labels are not bound to inputs, so use field names) and go to step 2', async () => {
      await page.locator('input[name="first_name"]').fill(`E2E ${RUN_ID}`)
      await page.locator('input[name="last_name"]').fill('Category')
      await page.getByRole('button', { name: /^Next$/ }).click()
      await expect.soft(text(page, /Step 2 of 4/i)).toBeVisible()
    })
    const fs = page.getByTestId('student-category-fields')
    await fs.scrollIntoViewIfNeeded()
    await expect.soft(fs.getByText('Admission category')).toBeVisible()
    await expect.soft(fs.getByLabel('Category')).toBeVisible()
    await expect.soft(fs.getByLabel('Remarks')).toBeVisible()
    await expect.soft(fs.getByLabel('RTE reference number')).toHaveCount(0)
    await rec.snap(page, 'category-general')
    await rec.step('RTE category reveals reference number and ticks RTE', async () => {
      await fs.getByLabel('Category').selectOption({ label: 'RTE 25% quota' })
      await expect.soft(fs.getByLabel('Admitted under RTE')).toBeChecked()
      await expect.soft(fs.getByLabel('Admitted under RTE')).toBeDisabled()
      await expect.soft(fs.getByLabel('RTE reference number')).toBeVisible()
      for (const o of ['General', 'Staff ward', 'Sibling', 'Sports quota', 'Other']) {
        await expect.soft(fs.locator('option', { hasText: o }), `option ${o}`).toHaveCount(1)
      }
    })
    await fs.scrollIntoViewIfNeeded()
    await rec.snap(page, 'category-rte')
  })
})
