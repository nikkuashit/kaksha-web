import { test, expect, getRecorder, goto, expectHealthy, heading, toast, pickFirstOption, settle } from './helpers'

const rec = getRecorder('09-board-report-cards')
test.afterEach(() => rec.flush())

test.describe('09 board report cards', () => {
  test('settings: report card format board and language', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    const card = page.getByRole('region', { name: /Report card format/i })
    await expect.soft(heading(page, /Report card format/i)).toBeVisible()
    await expectHealthy(page, 'settings')
    const board = card.getByLabel('Board')
    const lang = card.getByLabel('Language')
    await expect.soft(board).toBeVisible()
    await expect.soft(lang).toBeVisible()
    const origBoard = await board.inputValue()
    const origLang = await lang.inputValue()
    await rec.snap(page, 'settings-initial')

    await rec.step('choose CBSE + English and Hindi and save', async () => {
      for (const o of ['Generic (current layout)', 'CBSE', 'ICSE', 'State board']) {
        await expect.soft(board.locator('option', { hasText: o }), `board option ${o}`).toHaveCount(1)
      }
      await board.selectOption({ label: 'CBSE' })
      await lang.selectOption({ label: 'English + Hindi' })
      await rec.snap(page, 'settings-changed')
      await card.getByRole('button', { name: /^Save format$/ }).click()
      await expect.soft(toast(page, /Report card format saved/i)).toBeVisible()
    })
    await rec.step('persists after reload', async () => {
      await page.reload()
      await settle(page)
      await expect.soft(page.getByRole('region', { name: /Report card format/i }).getByLabel('Board')).toHaveValue('cbse')
      await expect.soft(page.getByRole('region', { name: /Report card format/i }).getByLabel('Language')).toHaveValue('en_hi')
    })
    await rec.snap(page, 'settings-persisted')
    await rec.step('restore', async () => {
      const c = page.getByRole('region', { name: /Report card format/i })
      await c.getByLabel('Board').selectOption(origBoard)
      await c.getByLabel('Language').selectOption(origLang)
      await c.getByRole('button', { name: /^Save format$/ }).click()
      await expect.soft(toast(page, /Report card format saved/i)).toBeVisible()
    })
  })

  test('report card page: board/language selector with School default', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/report-cards')
    await expect.soft(heading(page, /^Report Cards$/i)).toBeVisible()
    await expectHealthy(page, 'report cards')
    await rec.snap(page, 'page-initial')
    await rec.step('select year, class, section, exam, student', async () => {
      // the filter labels are not bound to the selects, so address them by position
      const sel = page.locator('select').filter({ has: page.locator('option', { hasText: /^Select / }) })
      const year = sel.nth(0)
      if (!(await year.inputValue())) await pickFirstOption(year)
      await pickFirstOption(sel.nth(1))
      await pickFirstOption(sel.nth(2))
      await pickFirstOption(sel.nth(3))
      await pickFirstOption(sel.nth(4))
    })
    await rec.step('format selector is shown with School default', async () => {
      await expect.soft(page.getByText(/^Report Card:/).first()).toBeVisible()
      const board = page.getByLabel('Board')
      const lang = page.getByLabel('Language')
      await expect.soft(board).toBeVisible()
      await expect.soft(lang).toBeVisible()
      await expect.soft(board.locator('option', { hasText: 'School default' })).toHaveCount(1)
      await board.selectOption({ label: 'ICSE' })
      await lang.selectOption({ label: 'English + Hindi' })
      await expect.soft(page.getByRole('button', { name: /Download PDF/i })).toBeVisible()
    })
    await rec.snap(page, 'page-with-selector')
  })
})
