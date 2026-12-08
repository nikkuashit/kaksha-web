import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, pickStudent, isoDate, RUN_ID, settle } from './helpers'

const rec = getRecorder('04-nurse-desk')
test.afterEach(() => rec.flush())

const VACCINE = `E2E Polio ${RUN_ID}`

test.describe('04 nurse desk and health', () => {
  test('nurse desk: lookup and open health page', async ({ open }) => {
    const s = await open('nurse', rec)
    const { page } = s
    const st = await pickStudent()
    await goto(page, '/admin/nurse')
    await expect.soft(heading(page, /^Nurse desk$/i)).toBeVisible()
    await expect.soft(heading(page, /Find a student/i)).toBeVisible()
    await expectHealthy(page, 'nurse desk')
    await rec.snap(page, 'desk')
    await rec.step('search and open health page', async () => {
      await page.getByRole('textbox', { name: /Find a student/i }).fill(st.first_name)
      const link = page.getByRole('link', { name: /Open health page/i }).first()
      await expect(link).toBeVisible()
      await rec.snap(page, 'desk-search-results')
      await link.click()
      await expect.soft(page).toHaveURL(/\/admin\/students\/[^/]+\/health/)
    })
    await settle(page)
    await expect.soft(heading(page, /Student health/i)).toBeVisible()
    await rec.snap(page, 'health-page')
  })

  test('student health: vaccination and screening', async ({ open }) => {
    const s = await open('nurse', rec)
    const { page } = s
    const st = await pickStudent()
    await goto(page, `/admin/students/${st.id}/health`)
    await expect.soft(heading(page, /Student health/i)).toBeVisible()
    await expect.soft(heading(page, /^Vaccinations$/)).toBeVisible()
    await expect.soft(heading(page, /Health screenings/i)).toBeVisible()
    await expectHealthy(page, 'health page')
    await rec.snap(page, 'health-before')

    await rec.step('add an overdue vaccination', async () => {
      await page.getByLabel('Vaccine name').fill(VACCINE)
      await page.getByLabel('Dose number').fill('1')
      await page.getByLabel('Due date').fill(isoDate(-10))
      await page.getByRole('button', { name: 'Add', exact: true }).click()
      await expect.soft(text(page, VACCINE)).toBeVisible()
      await expect.soft(text(page, /\(overdue\)/i)).toBeVisible()
    })
    await rec.snap(page, 'vaccination-added')

    await rec.step('add a growth screening', async () => {
      const sec = page.getByRole('region', { name: /Health screenings/i })
      await sec.getByLabel('Screening', { exact: true }).selectOption({ label: 'Height and weight' })
      await sec.getByLabel('Result', { exact: true }).selectOption({ label: 'Needs follow-up' })
      await sec.getByLabel('Short note').fill(`E2E ${RUN_ID}`)
      await sec.getByLabel('Height (cm)').fill('130')
      await sec.getByLabel('Weight (kg)').fill('30')
      await sec.getByRole('button', { name: /Add screening/i }).click()
      await expect.soft(toast(page, /Screening saved/i)).toBeVisible()
      await expect.soft(sec.getByRole('cell', { name: /Height and weight/i }).first()).toBeVisible()
      await expect.soft(sec.getByText(new RegExp(`E2E ${RUN_ID}`)).first()).toBeVisible()
    })
    await rec.snap(page, 'screening-added')

    await rec.step('overdue vaccine shows on nurse desk', async () => {
      await goto(page, '/admin/nurse')
      await expect.soft(heading(page, /Overdue immunisations/i)).toBeVisible()
      await expect.soft(text(page, VACCINE)).toBeVisible()
    })
    await rec.snap(page, 'desk-overdue')

    await rec.step('cleanup vaccination', async () => {
      await goto(page, `/admin/students/${st.id}/health`)
      await page.getByRole('button', { name: `Delete ${VACCINE}` }).click()
      await expect.soft(page.getByText(VACCINE)).toHaveCount(0)
    })
  })
})
