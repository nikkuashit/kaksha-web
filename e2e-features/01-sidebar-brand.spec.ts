import { test, expect, getRecorder, goto, expectHealthy, settle } from './helpers'

const rec = getRecorder('01-sidebar-brand')
test.afterEach(() => rec.flush())

test.describe('01 sidebar brand', () => {
  test('expanded sidebar shows school name and byline', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await rec.step('open /admin', () => goto(page, '/admin'))
    await rec.step('brand title and byline', async () => {
      const aside = page.locator('aside').first()
      await expect.soft(aside.getByRole('heading', { name: 'Demo Academy' }).first()).toBeVisible()
      await expect.soft(aside.getByText('Kaksha by Curiosity Desk').first()).toBeVisible()
      const asides = await page.locator('aside').count()
      if (asides > 1) rec.add({ kind: 'note', test: 'brand', role: 'admin', page: page.url(), message: `${asides} <aside> elements (nested layout?)` })
    })
    await expectHealthy(page, '/admin')
    await rec.snap(page, 'expanded')
  })

  test('collapsed rail shows only the school letter', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin')
    await rec.step('collapse sidebar', async () => {
      await page.getByRole('button', { name: /collapse sidebar/i }).first().click()
      const aside = page.locator('aside').first()
      await expect.soft(aside.getByRole('heading', { name: 'Demo Academy' })).toHaveCount(0)
      await expect.soft(aside.getByText('Kaksha by Curiosity Desk')).toHaveCount(0)
      await expect.soft(aside.locator('div[aria-hidden="true"]').filter({ hasText: /^D$/ }).first()).toBeVisible()
    })
    await rec.snap(page, 'collapsed')
    await rec.step('expand again', async () => {
      await page.getByRole('button', { name: /expand sidebar/i }).first().click()
      await expect.soft(page.locator('aside').first().getByText('Kaksha by Curiosity Desk').first()).toBeVisible()
    })
    await rec.snap(page, 'expanded-again')
  })

  test('admin section tabs on /admin', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin')
    const tabs = ['Overview', 'Requests', 'Notifications', 'Reports', 'Analytics', 'Custom lists', 'Report queue', 'Notice banners']
    await rec.step('dashboard tabs are listed', async () => {
      for (const name of tabs) {
        await expect.soft(page.getByRole('link', { name: new RegExp(`^\\s*${name}\\s*$`, 'i') }).first(), `tab ${name}`).toBeVisible()
      }
    })
    await rec.snap(page, 'dashboard-tabs')
    await rec.step('click each tab', async () => {
      const targets: [string, RegExp][] = [
        ['Requests', /\/admin\/requests/], ['Notifications', /\/admin\/notifications/],
        ['Custom lists', /\/admin\/reports\/custom-lists/], ['Report queue', /\/admin\/reports\/queue/],
        ['Notice banners', /\/admin\/reports\/banners/], ['Overview', /\/admin\/?$/],
      ]
      for (const [name, re] of targets) {
        await page.getByRole('link', { name: new RegExp(`^\\s*${name}\\s*$`, 'i') }).first().click()
        await expect.soft(page, `after ${name}`).toHaveURL(re)
        await settle(page, 200)
      }
    })
    await rec.step('Students section shows its tabs', async () => {
      await page.locator('aside nav').getByRole('link', { name: /^\s*Students\s*$/ }).first().click()
      await settle(page)
      for (const name of ['Admissions', 'Attendance', 'Absence report', 'ID cards', 'Certificates']) {
        await expect.soft(page.getByRole('link', { name: new RegExp(`^\\s*${name}\\s*$`, 'i') }).first(), `tab ${name}`).toBeVisible()
      }
    })
    await rec.snap(page, 'students-tabs')
  })
})
