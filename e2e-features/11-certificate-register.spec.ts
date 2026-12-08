import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, captureDownload, pickStudent, RUN_ID } from './helpers'

const rec = getRecorder('11-certificate-register')
test.afterEach(() => rec.flush())

let issuedNumber = ''

test.describe('11 TC/CC register', () => {
  test('issue a CC, check number format', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    const st = await pickStudent()
    await goto(page, '/admin/certificates/register')
    await expect.soft(heading(page, /TC and CC register/i)).toBeVisible()
    await expectHealthy(page, 'register')
    await rec.snap(page, 'register-initial')

    await rec.step('issue Character Certificate', async () => {
      await page.getByRole('button', { name: /^Issue certificate$/ }).click()
      const dlg = page.getByRole('dialog', { name: /Issue certificate/i })
      await expect(dlg).toBeVisible()
      await dlg.getByLabel('Type').selectOption({ label: 'Character Certificate' })
      await dlg.getByPlaceholder(/Search number or student/i).fill(st.first_name)
      const list = dlg.getByRole('listbox')
      await expect(list).toBeVisible()
      await list.selectOption({ index: 0 })
      await dlg.getByLabel('Reason').fill(`E2E ${RUN_ID}`)
      await rec.snap(page, 'issue-dialog')
      await dlg.getByRole('button', { name: /^Issue certificate$/ }).click()
      const anyway = dlg.getByRole('button', { name: /Issue anyway/i })
      if (await anyway.isVisible({ timeout: 3_000 }).catch(() => false)) {
        rec.add({ kind: 'note', test: 'dues', role: 'admin', page: page.url(), message: 'fee-dues warning shown; acknowledging' })
        await anyway.click()
      }
      await expect(dlg).toBeHidden({ timeout: 15_000 })
      await page.waitForTimeout(500)
      // the newest row is the one just issued (register is newest-first)
      issuedNumber = ((await page.locator('tbody tr').first().locator('td').first().innerText()) ?? '').trim()
    })
    await rec.step('number format PREFIX-YEAR-NNNN', async () => {
      expect.soft(issuedNumber, 'number captured from toast').not.toBe('')
      expect.soft(issuedNumber).toMatch(/-\d{4}$/)
      expect.soft(issuedNumber).toMatch(/^[^-]*-[^-]+(-[^-]+)*-\d{4}$/)
      await expect.soft(page.getByRole('cell', { name: issuedNumber, exact: true })).toBeVisible()
    })
    await rec.snap(page, 'after-issue')
  })

  test('download PDF and cancel', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/certificates/register')
    const row = issuedNumber
      ? page.locator('tbody tr').filter({ hasText: issuedNumber }).first()
      : page.locator('tbody tr').filter({ hasText: /Issued/ }).first()
    await expect.soft(row, 'register row').toBeVisible()
    await rec.step('download PDF', async () => {
      const dl = await captureDownload(page, rec, 'certificate', () => row.getByRole('button', { name: /PDF/ }).click())
      if (dl) {
        expect.soft(dl.filename).toMatch(/\.pdf$/i)
        if (issuedNumber) expect.soft(dl.filename).toContain(issuedNumber)
      } else expect.soft(false, 'PDF download did not start').toBe(true)
    })
    await rec.step('cancel with reason', async () => {
      await row.getByRole('button', { name: /^Cancel$/ }).click()
      const dlg = page.getByRole('dialog', { name: /^Cancel$/ })
      await expect(dlg).toBeVisible()
      await expect.soft(dlg.getByText(/The number stays in the register/i)).toBeVisible()
      const confirm = dlg.getByRole('button', { name: /^Cancel$/ })
      await expect.soft(confirm).toBeDisabled()
      await dlg.getByLabel(/Reason for cancelling/i).fill('E2E cleanup')
      await rec.snap(page, 'cancel-dialog')
      await confirm.click()
      await expect.soft(toast(page, /Certificate cancelled/i)).toBeVisible()
      await expect.soft(row.getByText(/Cancelled/i)).toBeVisible()
      await expect.soft(row.getByRole('button', { name: /^Cancel$/ })).toHaveCount(0)
    })
    await rec.snap(page, 'after-cancel')
    await expect.soft(text(page, /Register no\./i)).toBeVisible()
  })
})
