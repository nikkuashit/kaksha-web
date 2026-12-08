import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, pickStudent, RUN_ID, settle } from './helpers'

const rec = getRecorder('02-behaviour-log')
test.afterEach(() => rec.flush())

const T1 = `E2E behaviour ${RUN_ID}`
const T2 = `E2E student-tab ${RUN_ID}`
const PRIVATE = `private counsellor note ${RUN_ID}`

test.describe('02 behaviour log', () => {
  test('admin creates an entry (with private note) on /admin/behaviour', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    const st = await pickStudent()
    await goto(page, '/admin/behaviour')
    await expect.soft(heading(page, /Behaviour and counselling log/i)).toBeVisible()
    await expectHealthy(page, 'behaviour page')
    await rec.snap(page, 'list-empty-or-existing')

    await rec.step('open form and fill', async () => {
      await page.getByRole('button', { name: /^Add entry$/i }).first().click()
      const form = page.getByRole('form', { name: /Add entry/i }).first()
      await form.getByPlaceholder(/Search a student/i).fill(st.first_name)
      const picker = form.locator('select[aria-label="Student"]')
      await expect(picker).toBeVisible()
      await picker.selectOption({ index: 0 })
      await form.locator('#bh-type').selectOption({ label: 'Counsellor session' })
      await form.locator('#bh-sev').selectOption({ label: 'Medium' })
      await form.locator('#bh-title').fill(T1)
      await form.locator('#bh-desc').fill('Created by the E2E suite.')
      await form.locator('#bh-fu').fill('Check in next week')
      await form.locator('#bh-priv').fill(PRIVATE)
      await rec.snap(page, 'form-filled')
      await form.getByRole('button', { name: /^Save entry$/i }).click()
    })
    await rec.step('entry appears with private badge and note', async () => {
      await expect.soft(toast(page, /Entry saved/i)).toBeVisible()
      await expect.soft(text(page, T1)).toBeVisible()
      await expect.soft(text(page, PRIVATE)).toBeVisible()
      await expect.soft(page.getByText(/^Private$/).first()).toBeVisible()
    })
    await rec.snap(page, 'after-save')
  })

  test('student page Behaviour tab: add an entry', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    const st = await pickStudent()
    await goto(page, `/admin/students/${st.id}`)
    await rec.step('open Behaviour tab', async () => {
      await page.getByRole('tab', { name: /^Behaviour$/i }).click()
      await expect.soft(heading(page, /Behaviour and counselling log/i)).toBeVisible()
    })
    await rec.snap(page, 'student-behaviour-tab')
    await rec.step('add entry (student fixed, no picker)', async () => {
      await page.getByRole('button', { name: /^Add entry$/i }).first().click()
      const form = page.getByRole('form', { name: /Add entry/i }).first()
      await expect.soft(form.getByPlaceholder(/Search a student/i)).toHaveCount(0)
      await form.locator('#bh-type').selectOption({ label: 'Achievement' })
      await form.locator('#bh-title').fill(T2)
      await form.getByRole('button', { name: /^Save entry$/i }).click()
      await expect.soft(text(page, T2)).toBeVisible()
    })
    await rec.snap(page, 'student-behaviour-after-add')
  })

  test('counsellor sees the entry and private note', async ({ open }) => {
    const s = await open('counsellor', rec)
    const { page } = s
    await goto(page, '/admin/behaviour')
    await expect.soft(heading(page, /Behaviour and counselling log/i)).toBeVisible()
    await page.getByPlaceholder(/Search title or student/i).fill(RUN_ID)
    await settle(page)
    await expect.soft(text(page, T1), 'entry created by admin').toBeVisible()
    await expect.soft(text(page, PRIVATE), 'private note visible to counsellor').toBeVisible()
    await expectHealthy(page, 'counsellor behaviour')
    await rec.snap(page, 'counsellor-view')
  })

  test('teacher /staff/behaviour has no private notes field', async ({ open }) => {
    const s = await open('teacher', rec)
    const { page } = s
    await goto(page, '/staff/behaviour')
    await expect.soft(heading(page, /Behaviour and counselling log/i)).toBeVisible()
    await expectHealthy(page, 'staff behaviour')
    await expect.soft(page.getByText(PRIVATE)).toHaveCount(0)
    await rec.snap(page, 'teacher-list')
    await rec.step('teacher form lacks private notes', async () => {
      await page.getByRole('button', { name: /^Add entry$/i }).first().click()
      await expect.soft(page.locator('#bh-priv')).toHaveCount(0)
      await expect.soft(page.locator('#bh-type')).toBeVisible()
      const opts = await page.locator('#bh-type option').allTextContents()
      rec.add({ kind: 'note', test: 'teacher', role: 'teacher', page: page.url(), message: `teacher entry types: ${opts.join(', ')}` })
    })
    await rec.snap(page, 'teacher-form')
  })
})
