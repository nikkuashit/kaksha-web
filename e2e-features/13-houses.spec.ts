import { test, expect, getRecorder, goto, expectHealthy, heading, text, toast, apiGet, RUN_ID, settle } from './helpers'

const rec = getRecorder('13-houses')
test.afterEach(() => rec.flush())

test.describe('13 houses', () => {
  test('admin houses: leaderboard, members preview, points', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/houses')
    await expect.soft(heading(page, /Houses and sports/i)).toBeVisible()
    await expectHealthy(page, 'houses')
    for (const t of ['Leaderboard', 'Houses', 'Students', 'Points', 'Events']) {
      await expect.soft(page.getByRole('tab', { name: new RegExp(`^${t}$`) }), `tab ${t}`).toBeVisible()
    }
    await rec.step('leaderboard', async () => {
      await expect.soft(page.getByTestId('leaderboard').or(page.getByText(/No houses yet/i))).toBeVisible()
    })
    await rec.snap(page, 'leaderboard')

    await rec.step('houses tab', async () => {
      await page.getByRole('tab', { name: /^Houses$/ }).click()
      await expect.soft(page.getByRole('button', { name: /New house/i })).toBeVisible()
    })
    await rec.snap(page, 'houses-tab')

    await rec.step('members tab: auto-assign preview (nothing saved)', async () => {
      await page.getByRole('tab', { name: /^Students$/ }).click()
      await expect.soft(text(page, /Spreads students without a house evenly/i)).toBeVisible()
      await expect.soft(text(page, /Students without a house/i)).toBeVisible()
      await page.getByRole('button', { name: /^Preview$/ }).click()
      await expect.soft(page.getByTestId('auto-preview')).toBeVisible()
      const t = await page.getByTestId('auto-preview').innerText().catch(() => '')
      rec.add({ kind: 'note', test: 'auto-preview', role: 'admin', page: page.url(), message: `preview: ${t}` })
    })
    await rec.snap(page, 'members-preview')

    await rec.step('points tab: award and revert', async () => {
      await page.getByRole('tab', { name: /^Points$/ }).click()
      const house = page.getByRole('combobox', { name: /^House/ })
      await expect(house.locator('option').nth(1)).toBeAttached()
      await house.selectOption({ index: 1 })
      await page.getByLabel(/^Points/).first().fill('5')
      await page.getByLabel('Reason', { exact: true }).fill(`E2E points ${RUN_ID}`)
      await page.getByRole('button', { name: /Award points/i }).click()
      await expect.soft(toast(page, /Saved/i)).toBeVisible()
      await expect.soft(text(page, `E2E points ${RUN_ID}`)).toBeVisible()
      await rec.snap(page, 'points-awarded')
      await house.selectOption({ index: 1 })
      await page.getByLabel(/^Points/).first().fill('-5')
      await page.getByLabel('Reason', { exact: true }).fill(`E2E revert ${RUN_ID}`)
      await page.getByRole('button', { name: /Award points/i }).click()
      await expect.soft(text(page, `E2E revert ${RUN_ID}`)).toBeVisible()
    })
    await rec.snap(page, 'points-reverted')

    await rec.step('events tab', async () => {
      await page.getByRole('tab', { name: /^Events$/ }).click()
      await expect.soft(page.getByLabel('New event')).toBeVisible()
    })
    await rec.snap(page, 'events')
  })

  test('student profile shows house', async ({ open }) => {
    const s = await open('student', rec)
    const { page } = s
    await goto(page, '/student/profile')
    await expectHealthy(page, 'student profile')
    await expect.soft(page.getByText(/^House$/).first()).toBeVisible()
    const val = await page.getByText(/^House$/).first().locator('xpath=following-sibling::*[1]').innerText().catch(() => '')
    rec.add({ kind: 'note', test: 'student-house', role: 'student', page: page.url(), message: `house value: "${val}"` })
    await rec.snap(page, 'student-profile')
  })

  test('parent child page shows My house card', async ({ open }) => {
    const s = await open('parent', rec)
    const { page } = s
    const kids = await apiGet<{ children: { id: string; name: string }[] }>('parent', '/academics/parent-dashboard/my_children/')
    const child = kids.children?.[0]
    if (!child) {
      rec.add({ kind: 'note', test: 'parent-house', role: 'parent', page: '', message: 'demo_parent has no children' })
      expect.soft(false, 'demo_parent has a child').toBe(true)
      return
    }
    await goto(page, `/parent/child/${child.id}`)
    await expectHealthy(page, 'parent child page')
    await expect.soft(heading(page, /^My house$/i)).toBeVisible()
    await expect.soft(page.getByText(/points|No house assigned yet/i).first()).toBeVisible()
    await rec.snap(page, 'parent-child-house')
    await settle(page)
  })
})
