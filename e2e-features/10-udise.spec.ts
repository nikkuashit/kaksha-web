import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, captureDownload } from './helpers'

const rec = getRecorder('10-udise')
test.afterEach(() => rec.flush())

test.describe('10 UDISE+ export', () => {
  test('validation table, edit dialog, download', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/certificates/udise')
    await expect.soft(heading(page, /UDISE\+-style export/i)).toBeVisible()
    await expect.soft(page.getByRole('note')).toContainText(/not an official UDISE\+ upload file/i)
    await expectHealthy(page, 'udise')
    for (const label of ['Students', 'Ready', 'Need fixing']) {
      await expect.soft(page.getByText(new RegExp(`^\\d*\\s*${label}$`)).first(), `stat ${label}`).toBeVisible()
    }
    await expect.soft(page.getByRole('button', { name: /Download Excel/i })).toBeVisible()
    await expect.soft(page.getByRole('button', { name: /Download CSV/i })).toBeVisible()
    await rec.snap(page, 'validation')

    await rec.step('re-check data', async () => {
      await page.getByRole('button', { name: /^Check data$/ }).click()
    })

    const fix = page.getByRole('button', { name: /^Fix$/ }).first()
    if ((await fix.count()) === 0) {
      await expect.soft(text(page, /Every student has all mandatory fields/i)).toBeVisible()
      rec.add({ kind: 'note', test: 'udise', role: 'admin', page: page.url(), message: 'no incomplete students: edit dialog not exercised' })
    } else {
      await expect.soft(page.getByRole('columnheader', { name: /Missing/i })).toBeVisible()
      await rec.step('open the Fix dialog and save details', async () => {
        await fix.click()
        const dlg = page.getByRole('dialog', { name: /Statutory details/i })
        await expect(dlg).toBeVisible()
        for (const l of ['Social category', 'Religion', 'Mother tongue', 'Disability', 'Previous school', 'BPL family']) {
          await expect.soft(dlg.getByLabel(l), `field ${l}`).toBeVisible()
        }
        // RTE is recorded on the admission category now: shown here as read-only text, not an editable box
        await expect.soft(dlg.getByTestId('rte-readonly'), 'RTE shown read-only').toBeVisible()
        await expect.soft(dlg.getByLabel(/parent has agreed/i), 'ID number consent').toBeVisible()
        await rec.snap(page, 'edit-dialog')
        await dlg.getByLabel('Social category').selectOption({ label: 'GENERAL' })
        await dlg.getByLabel('Religion').fill('Hindu')
        await dlg.getByLabel('Mother tongue').fill('Hindi')
        await dlg.getByRole('button', { name: /^Save$/ }).click()
        await expect.soft(toast(page, /Details saved/i)).toBeVisible()
      })
      await rec.snap(page, 'after-fix')
    }

    await rec.step('only complete + CSV download', async () => {
      await page.getByLabel(/Only students with complete data/i).check()
      const dl = await captureDownload(page, rec, 'udise', () => page.getByRole('button', { name: /Download CSV/i }).click())
      if (dl) expect.soft(dl.filename).toMatch(/udise.*\.csv$/i)
      else expect.soft(false, 'CSV download did not start').toBe(true)
    })
    await rec.snap(page, 'final')
  })
})
