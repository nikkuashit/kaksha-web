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
      // the filter labels are bound to their selects (htmlFor/id), so address them by label
      const year = page.getByLabel('Academic Year', { exact: true })
      const grade = page.getByLabel('Class/Grade', { exact: true })
      const section = page.getByLabel('Section', { exact: true })
      const exam = page.getByLabel('Exam', { exact: true })
      const student = page.getByLabel('Student', { exact: true })
      if (!(await year.inputValue())) await pickFirstOption(year)
      await pickFirstOption(grade)
      await pickFirstOption(section)
      // the exam is optional for the preview (needed only for the PDF), and not every section has a published one
      if ((await exam.locator('option').count()) >= 2) await exam.selectOption({ index: 1 })
      await pickFirstOption(student)
    })
    await rec.step('format selector is shown with School default', async () => {
      await expect.soft(page.getByText(/^Report Card:/).first()).toBeVisible()
      const board = page.getByRole('combobox', { name: /^Board/ })
      const lang = page.getByRole('combobox', { name: /^Language/ })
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
