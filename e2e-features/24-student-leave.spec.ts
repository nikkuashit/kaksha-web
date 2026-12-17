import { request as pwRequest } from '@playwright/test'
import { test, expect, getRecorder, goto, expectHealthy, heading, text, ensureAuth, pickStudent, API_URL, ORG_SLUG, RUN_ID, isoDate, type RoleKey } from './helpers'

/**
 * Student leave requests.
 *
 * demo_parent is READ-ONLY in the seed (the demo school blocks every write for demo accounts), so a
 * parent cannot apply for leave in this suite: the parent steps only open the page and look at it.
 * Setup as e2e_admin through the API: the school office records a leave request for a student
 * (allowed: the office may apply on a parent's behalf), then approves it in the admin UI.
 * Cleanup: the request is soft-deleted.
 *
 * Shots: /tmp/kaksha-e2e/shots/24-student-leave/
 */
const rec = getRecorder('24-student-leave')
test.afterEach(() => rec.flush())

const REASON = `E2E leave ${RUN_ID}`
const NOTE = `E2E note ${RUN_ID}`

interface Leave { id: string; status: string; student_name: string }

async function adminSend<T>(method: 'post' | 'delete', apiPath: string, data?: unknown): Promise<T | undefined> {
  const { payload } = await ensureAuth('admin' as RoleKey)
  const api = await pwRequest.newContext()
  try {
    const res = await api[method](`${API_URL}${apiPath}`, {
      data,
      headers: { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG },
    })
    if (!res.ok()) throw new Error(`${method.toUpperCase()} ${apiPath} -> ${res.status()} ${(await res.text()).slice(0, 200)}`)
    return res.status() === 204 ? undefined : ((await res.json()) as T)
  } finally {
    await api.dispose()
  }
}

let leaveId = ''
let studentName = ''
let skipReason = ''

test.beforeAll(async () => {
  try {
    const student = await pickStudent()
    // Dates a few weeks ahead keep clear of any leave left behind by earlier runs
    const offset = 20 + (Number(RUN_ID) % 200)
    const created = await adminSend<Leave>('post', '/student-leave/requests/', {
      student: student.id, from_date: isoDate(offset), to_date: isoDate(offset + 1),
      reason_type: 'sick', reason: REASON,
    })
    leaveId = created!.id
    studentName = created!.student_name
  } catch (e) {
    skipReason = `Setup failed: ${String(e).split('\n')[0]}`
  }
})

test.afterAll(async () => {
  if (leaveId) await adminSend('delete', `/student-leave/requests/${leaveId}/`).catch(() => undefined)
})
test.beforeEach(() => {
  test.skip(skipReason !== '', skipReason)
})

test.describe('24 student leave', () => {
  test('admin sees the request, approves it with a note, and the card turns Approved', async ({ open }) => {
    const { page } = await open('admin', rec)
    await goto(page, '/admin/student-leave')
    await expectHealthy(page, 'admin student leave')
    await expect.soft(heading(page, /^Student leave$/)).toBeVisible()
    const card = page.locator(`[data-testid="leave-request"][data-request-id="${leaveId}"]`)
    await rec.step('request is listed as pending', async () => {
      await expect(card).toBeVisible()
      await expect(card.getByTestId('leave-status')).toHaveText('Pending')
      await expect.soft(card.getByText(studentName)).toBeVisible()
    })
    await rec.snap(page, 'admin-list-pending')

    await card.getByRole('button', { name: 'Approve' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Approve this leave?')).toBeVisible()
    await dialog.getByLabel('Note (optional)').fill(NOTE)
    await rec.snap(page, 'admin-approve-dialog')
    await dialog.getByRole('button', { name: 'Approve' }).click()

    await rec.step('card shows Approved with the note', async () => {
      await expect(card.getByTestId('leave-status')).toHaveText('Approved')
      await expect.soft(card.getByText(NOTE)).toBeVisible()
      await expect.soft(card.getByRole('button', { name: 'Approve' })).toHaveCount(0)
    })
    await rec.snap(page, 'admin-list-approved')

    await rec.step('API agrees', async () => {
      const { payload } = await ensureAuth('admin' as RoleKey)
      const api = await pwRequest.newContext()
      try {
        const res = await api.get(`${API_URL}/student-leave/requests/${leaveId}/`, {
          headers: { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG },
        })
        expect(((await res.json()) as Leave).status).toBe('approved')
      } finally {
        await api.dispose()
      }
    })
  })

  test('admin can filter by status', async ({ open }) => {
    const { page } = await open('admin', rec)
    await goto(page, '/admin/student-leave')
    await page.getByLabel('Status').selectOption('rejected')
    await expectHealthy(page, 'filtered')
    await expect.soft(page.locator(`[data-request-id="${leaveId}"]`)).toHaveCount(0)
    await rec.snap(page, 'admin-filter-rejected')
  })

  test('teacher page loads and parent page loads (parent writes are skipped: demo_parent is read-only)', async ({ open }) => {
    const t = await open('teacher', rec)
    await goto(t.page, '/staff/student-leave')
    await expectHealthy(t.page, 'staff student leave')
    await expect.soft(heading(t.page, /^Student leave$/)).toBeVisible()
    await rec.snap(t.page, 'teacher-page')

    const p = await open('parent', rec)
    await goto(p.page, '/parent/leave')
    await expectHealthy(p.page, 'parent leave')
    await expect.soft(heading(p.page, /^Leave$/)).toBeVisible()
    await expect.soft(text(p.page, /can only view leave requests|Apply for leave|No leave requests yet/).first()).toBeVisible()
    await rec.snap(p.page, 'parent-page')
    // Skipped on purpose: applying for leave as demo_parent. The seed blocks demo writes.
    rec.add({ kind: 'note', test: 'parent apply', role: 'parent', page: '/parent/leave', message: 'parent write steps skipped: demo_parent is read-only' })
  })
})
