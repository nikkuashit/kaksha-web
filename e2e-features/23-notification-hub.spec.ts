import { request as pwRequest } from '@playwright/test'
import { test, expect, getRecorder, goto, expectHealthy, heading, toast, ensureAuth, API_URL, ORG_SLUG, BASE_URL } from './helpers'

/**
 * Notification hub screens (alerts and reminders).
 *
 * - School admin (e2e_admin): Admin > Communication > Alerts & reminders. Turns the hub on in the test school,
 *   edits a wait time and sees it saved, tries "Send me a test", opens the call tasks and delivery log.
 *   Everything it changes is put back in afterAll (hub off, policy reset).
 * - Call task claim / complete: a call task can only be created by the hub itself (publish is not a public API),
 *   so that part is skipped with a message.
 * - Public acknowledgement page /ack/<token>: no login. A made-up token must show the friendly "could not open" page.
 * - Parent preferences: demo_parent is a read-only demo account, so the persistence check skips with a message
 *   when the API refuses the change.
 *
 * The CI seed is `seed_e2e_features` (demo-academy, e2e_admin, no hub settings). Tests run in order and share state.
 */
const rec = getRecorder('23-notification-hub')
test.describe.configure({ mode: 'serial' })
test.afterEach(() => rec.flush())

type Json = Record<string, unknown>

/** Authenticated JSON call to the hub API as the school admin. */
async function hubCall<T = Json>(method: 'GET' | 'PATCH', apiPath: string, data?: Json): Promise<T> {
  const { payload } = await ensureAuth('admin')
  const api = await pwRequest.newContext()
  try {
    const res = await api.fetch(`${API_URL}/notifications/hub/${apiPath}`, {
      method,
      data,
      headers: { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG },
    })
    if (!res.ok()) throw new Error(`${method} ${apiPath} -> ${res.status()} ${await res.text()}`)
    return (await res.json()) as T
  } finally {
    await api.dispose()
  }
}

let initiallyEnabled = false
let touched = false

test.beforeAll(async () => {
  const s = await hubCall<{ enabled: boolean }>('GET', 'settings/')
  initiallyEnabled = s.enabled
})

test.afterAll(async () => {
  if (!touched) return
  // leave the test school as we found it: hub back to its first state, policy back to the defaults
  await hubCall('PATCH', 'settings/', { enabled: initiallyEnabled }).catch(() => undefined)
  await hubCall('PATCH', 'policies/fee_due_soon/', { reset: true }).catch(() => undefined)
})

test.describe('23 notification hub: school admin', () => {
  test('opens Alerts & reminders from the Communication section and shows the overview', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404] // /health/ and /deliveries/ may not exist on an older API
    await goto(page, '/admin/communications')
    await expect(page.getByRole('link', { name: 'Alerts & reminders' })).toBeVisible()
    await page.getByRole('link', { name: 'Alerts & reminders' }).click()
    await expect(page).toHaveURL(/\/admin\/notifications\/hub$/)
    await expectHealthy(page, 'hub')
    await expect(heading(page, /^Alerts & reminders$/)).toBeVisible()
    await expect(page.getByRole('tab')).toHaveCount(5)
    await expect(page.getByTestId('hub-master-card')).toBeVisible()
    await expect(page.getByTestId('hub-mode-badge')).toBeVisible()
    await expect(page.getByTestId('hub-usage-card')).toBeVisible()
    await rec.snap(page, 'overview')
  })

  test('turns the hub on after a confirmation, and the API agrees', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    await goto(page, '/admin/notifications/hub')
    const sw = page.getByTestId('hub-master-switch')
    await expect(sw).toBeVisible()
    if (initiallyEnabled) {
      rec.add({ kind: 'note', test: 'turn on', role: 'admin', page: page.url(), message: 'hub was already on; skipped the turn-on step' })
      await expect(sw).toHaveAttribute('aria-checked', 'true')
      return
    }
    touched = true
    await expect(sw).toHaveAttribute('aria-checked', 'false')
    await sw.click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('Turn on alerts and reminders?')
    await rec.snap(page, 'confirm-on')
    await dialog.getByRole('button', { name: 'Turn on' }).click()
    await expect(toast(page, 'Alerts and reminders are on.')).toBeVisible()
    await expect(sw).toHaveAttribute('aria-checked', 'true')
    expect((await hubCall<{ enabled: boolean }>('GET', 'settings/')).enabled).toBe(true)
    await rec.snap(page, 'enabled')
  })

  test('edits a wait time, sees it saved, then resets it to the default', async ({ open }) => {
    touched = true
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    await goto(page, '/admin/notifications/hub')
    await page.getByRole('tab', { name: 'When we contact parents' }).click()
    const card = page.getByTestId('policy-fee_due_soon')
    await expect(card).toBeVisible()
    await expect(card.getByTestId('severity-chip')).toContainText('Level 2')
    await expect(card.getByTestId('step-sentence').first()).toContainText('Right away')
    const wait = page.getByTestId('step-fee_due_soon-1').getByLabel('Wait before the next step')
    await wait.fill('7')
    await expect(card.getByTestId('step-sentence').nth(1)).toContainText('After 7 minutes')
    await rec.snap(page, 'policy-edited')
    await page.getByTestId('policy-save-fee_due_soon').click()
    await expect(toast(page, '"Fee due soon" saved.')).toBeVisible()
    await expect(page.getByTestId('policy-customised')).toBeVisible()
    await expect(page.getByTestId('step-fee_due_soon-1').getByLabel('Wait before the next step')).toHaveValue('7')

    const policies = await hubCall<{ results: { event_type: string; ladder: { wait_seconds: number }[]; customised: boolean }[] }>('GET', 'policies/')
    const row = policies.results.find((p) => p.event_type === 'fee_due_soon')
    expect(row?.customised).toBe(true)
    expect(row?.ladder[0].wait_seconds).toBe(420)

    // reload: the saved value is still there
    await page.reload()
    await page.getByRole('tab', { name: 'When we contact parents' }).click()
    await expect(page.getByTestId('step-fee_due_soon-1').getByLabel('Wait before the next step')).toHaveValue('7')

    await page.getByTestId('policy-reset-fee_due_soon').click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reset to default' }).click()
    await expect(toast(page, '"Fee due soon" is back to the standard steps.')).toBeVisible()
    await expect(page.getByTestId('step-fee_due_soon-1').getByLabel('Wait before the next step')).toHaveValue('10')
    await expect(page.getByTestId('policy-customised')).toHaveCount(0)
  })

  test('a critical event cannot be switched off and keeps its required channels locked', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    await goto(page, '/admin/notifications/hub')
    await page.getByRole('tab', { name: 'When we contact parents' }).click()
    const card = page.getByTestId('policy-child_absent_no_leave')
    await expect(card).toBeVisible()
    await expect(page.getByTestId('policy-enabled-child_absent_no_leave')).toBeDisabled()
    const step1 = page.getByTestId('step-child_absent_no_leave-1')
    await expect(step1.getByLabel('WhatsApp')).toBeDisabled()
    await expect(step1.getByLabel('SMS')).toBeDisabled()
    await rec.snap(page, 'critical-locked')
  })

  test('school hours and rules show the Asia/Kolkata default and the voice-call rule', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    await goto(page, '/admin/notifications/hub')
    await page.getByRole('tab', { name: 'School hours and rules' }).click()
    await expect(page.getByTestId('hub-hours-form')).toBeVisible()
    await expect(page.getByLabel('Time zone')).toHaveValue('Asia/Kolkata')
    await expect(page.getByTestId('hub-voice-note')).toContainText('only made during school hours')
    await expect(page.getByTestId('hub-consent-switch')).toBeVisible()
    await rec.snap(page, 'hours')
  })

  test('"Send me a test" reports a result (skips quietly when the admin has no phone)', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [400, 404, 502]
    await goto(page, '/admin/notifications/hub')
    await page.getByTestId('hub-test-send').click()
    const result = page.getByTestId('hub-test-result')
    await expect(result.getByRole('status').or(result.getByRole('alert'))).toBeVisible()
    const text = (await result.innerText()).trim()
    await rec.snap(page, 'test-send')
    test.skip(/phone number/i.test(text), `e2e_admin has no phone number in the profile, so the test message cannot be sent (${text})`)
    expect(text).toMatch(/Test sent to \*+\d{0,4}|could not be sent/)
    if (/Test sent to/.test(text)) {
      await expect(toast(page, /Test sent to/)).toBeVisible()
    }
  })

  test('call tasks and the delivery log open, with empty or error states handled', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    await goto(page, '/admin/notifications/hub')
    await page.getByRole('tab', { name: 'Call tasks' }).click()
    const panel = page.getByTestId('call-tasks-panel')
    await expect(panel).toBeVisible()
    await expect(panel.getByTestId('call-filter-open')).toBeVisible()
    await expect(panel.getByTestId('call-filter-mine')).toBeVisible()
    await expect(panel.getByTestId('call-filter-done')).toBeVisible()
    await rec.snap(page, 'call-tasks')

    await page.getByRole('tab', { name: 'Delivery log' }).click()
    const log = page.getByTestId('delivery-log')
    await expect(log).toBeVisible()
    await expect(log.getByLabel('Status')).toBeVisible()
    await expect(log.getByLabel('Channel')).toBeVisible()
    await expect(log.getByLabel('Alert type')).toBeVisible()
    await expect(log.getByText('Message text and full phone numbers are never shown here.')).toBeVisible()
    // any phone number shown in the log is masked
    const contacts = await log.getByTestId('delivery-contact').allInnerTexts()
    for (const c of contacts) expect(c).toMatch(/^(\*{6}\d{4}|-)$/)
    await rec.snap(page, 'delivery-log')
  })

  test('/admin/call-tasks opens for the school admin', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/call-tasks')
    await expectHealthy(page, 'admin call tasks')
    await expect(page.getByTestId('call-tasks-panel')).toBeVisible()
  })

  test('call task: claim, reveal the number, complete with notes, reassign', async () => {
    test.skip(true, 'A call task is created by the hub worker (publish() is not a public API), so there is no way to create one through the API with e2e_admin. Covered by the component tests.')
  })

  test('the student page has a Notifications tab', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    s.allowed = [404]
    const { pickStudent } = await import('./helpers')
    const student = await pickStudent()
    await goto(page, `/admin/students/${student.id}`)
    await page.getByRole('tab', { name: 'Notifications' }).click()
    const panel = page.getByTestId('student-notifications')
    await expect(panel).toBeVisible()
    await expect(panel.getByTestId('event-timeline').or(panel.getByTestId('student-notifications-empty'))).toBeVisible()
    await rec.snap(page, 'student-notifications')
  })
})

test.describe('23 notification hub: staff roles', () => {
  test('a teacher opens /staff/call-tasks from the staff menu', async ({ open }) => {
    const s = await open('teacher', rec)
    const { page } = s
    await goto(page, '/staff')
    await goto(page, '/staff/call-tasks')
    await expectHealthy(page, 'staff call tasks')
    await expect(page.getByTestId('call-tasks-panel')).toBeVisible()
    await expect(page.getByTestId('call-task-reassign')).toHaveCount(0)
    await rec.snap(page, 'staff-call-tasks')
  })

  test('a clerk sees Call tasks but not Alerts & reminders settings', async ({ open }) => {
    const s = await open('clerk', rec)
    const { page } = s
    await goto(page, '/admin/call-tasks')
    await expect(page.getByTestId('call-tasks-panel')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Alerts & reminders' })).toHaveCount(0)
  })
})

test.describe('23 notification hub: parents (public page and preferences)', () => {
  test('/ack/<token> with a made-up token shows the friendly "could not open" page, in English and Hindi', async ({ browser }) => {
    const ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 390, height: 800 } })
    const page = await ctx.newPage()
    try {
      await page.goto('/ack/not-a-real-token', { waitUntil: 'domcontentloaded' })
      const box = page.getByTestId('ack-invalid')
      await expect(box).toBeVisible()
      await expect(box).toContainText('We could not open this link')
      await expect(page.getByTestId('ack-confirm')).toHaveCount(0)
      await rec.snap(page, 'ack-invalid')
      await page.getByRole('group', { name: /language/i }).getByRole('button', { name: /हिं/ }).first().click()
      await expect(box).toContainText('हम यह लिंक नहीं खोल सके')
    } finally {
      await ctx.close()
    }
  })

  test('the preferences page opens from the parent notifications page and shows the safety note', async ({ open }) => {
    const s = await open('parent', rec)
    const { page } = s
    s.allowed = [403, 404]
    await goto(page, '/parent/notifications')
    await page.getByRole('link', { name: /notification preferences/i }).first().click()
    await expect(page).toHaveURL(/\/parent\/notifications\/preferences$/)
    await expect(heading(page, /^Notification preferences$/)).toBeVisible()
    const root = page.getByTestId('guardian-preferences')
    const loaded = root.getByTestId('pref-switch-whatsapp')
    const failed = root.getByRole('button', { name: 'Try again' })
    await expect(loaded.or(failed)).toBeVisible()
    if (await loaded.isVisible()) {
      await expect(root.getByTestId('prefs-critical')).toContainText('we may still call you')
      await expect(root.getByTestId('prefs-quiet')).toContainText('school hours')
    } else {
      rec.add({ kind: 'note', test: 'parent prefs', role: 'parent', page: page.url(), message: 'demo_parent has no guardian record; preferences could not load' })
    }
    await rec.snap(page, 'parent-preferences')
  })

  test('toggling a channel persists (skips when the parent login is a read-only demo)', async ({ open }) => {
    const s = await open('parent', rec)
    const { page } = s
    s.allowed = [403, 404]
    await goto(page, '/parent/notifications/preferences')
    const sw = page.getByTestId('pref-switch-sms')
    await expect(sw.or(page.getByRole('button', { name: 'Try again' }))).toBeVisible()
    test.skip(!(await sw.isVisible()), 'The parent login has no guardian record, so there are no preferences to change.')
    const before = await sw.getAttribute('aria-checked')
    await sw.click()
    const ok = toast(page, /SMS is (on|off)/)
    const refused = page.getByTestId('error-list')
    await expect(ok.or(refused)).toBeVisible()
    test.skip(await refused.isVisible(), 'demo_parent is a read-only demo account, so the API refuses the change. Use another seeded parent to check persistence.')
    await expect(sw).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true')
    await page.reload()
    await expect(page.getByTestId('pref-switch-sms')).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true')
    // put it back and wait for the confirmation so nothing is still in flight
    await page.getByTestId('pref-switch-sms').click()
    await expect(toast(page, /SMS is (on|off)/)).toBeVisible()
    await expect(page.getByTestId('pref-switch-sms')).toHaveAttribute('aria-checked', before ?? 'true')
  })
})
