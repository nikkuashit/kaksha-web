import { test, expect, getRecorder, goto, expectHealthy, heading, toast, settle } from './helpers'

const rec = getRecorder('05-attendance-notice')
test.afterEach(() => rec.flush())

const LABEL = /Notify parents when their child is marked absent/i

test.describe('05 attendance notice setting', () => {
  test('toggle absence notice setting, save, persist, restore', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    await expect.soft(heading(page, /^Settings$/)).toBeVisible()
    await expect.soft(heading(page, /^Attendance$/)).toBeVisible()
    await expectHealthy(page, 'settings')
    const box = page.getByLabel(LABEL)
    await expect.soft(page.getByText(/no absence notice is sent to any parent/i)).toBeVisible()
    await rec.snap(page, 'initial')

    const original = await box.isChecked()
    await rec.step('flip the toggle and save', async () => {
      await box.setChecked(!original)
      const save = page.getByRole('button', { name: /^Save settings$/ })
      await expect(save).toBeEnabled()
      await rec.snap(page, 'toggled')
      await save.click()
      await expect.soft(toast(page, /Attendance settings saved/i)).toBeVisible()
    })
    await rec.snap(page, 'saved')
    await rec.step('value persists after reload', async () => {
      await page.reload()
      await settle(page)
      await expect.soft(page.getByLabel(LABEL)).toBeChecked({ checked: !original })
    })
    await rec.step('restore original', async () => {
      await page.getByLabel(LABEL).setChecked(original)
      await page.getByRole('button', { name: /^Save settings$/ }).click()
      await expect.soft(toast(page, /Attendance settings saved/i)).toBeVisible()
    })
    await rec.snap(page, 'restored')
  })
})
