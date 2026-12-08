import { request as pwRequest } from '@playwright/test'
import { test, expect, getRecorder, goto, expectHealthy, heading, text, ensureAuth, apiGet, API_URL, ORG_SLUG, RUN_ID, isoDate, type RoleKey } from './helpers'

/**
 * Parent portal: shared behaviour notes and vaccinations for the parent's own child.
 *
 * Setup as e2e_admin through the API: one shared entry, one private entry (with a secret
 * private note) and one overdue immunisation for demo_parent's child. The parent must see
 * only the shared entry, never the private text, and the vaccine with its Overdue chip.
 * Cleanup: entries are soft-deleted, the vaccination is deleted.
 */
const rec = getRecorder('19-parent-health-behaviour')
test.afterEach(() => rec.flush())

const SHARED = `E2E Shared note ${RUN_ID}`
const PRIVATE = `E2E Private title ${RUN_ID}`
const SECRET = `E2E SECRET counsellor note ${RUN_ID}`
const VACCINE = `E2E Hepatitis ${RUN_ID}`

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

let childId = ''
let sharedId = ''
let privateId = ''
let vaccineId = ''
let skipReason = ''

test.beforeAll(async () => {
  try {
    const mine = await apiGet<{ children: { id: string }[] }>('parent', '/academics/parent-dashboard/my_children/')
    childId = mine.children[0]?.id ?? ''
    if (!childId) throw new Error('demo_parent has no linked child')
    const base = { student: childId, occurred_on: isoDate(-1), severity: 'low' }
    sharedId = (await adminSend<{ id: string }>('post', '/conduct/entries/', {
      ...base, entry_type: 'achievement', title: SHARED, description: 'Great teamwork', visible_to_parents: true,
    }))!.id
    privateId = (await adminSend<{ id: string }>('post', '/conduct/entries/', {
      ...base, entry_type: 'counsellor', title: PRIVATE, private_notes: SECRET, visible_to_parents: false,
    }))!.id
    vaccineId = (await adminSend<{ id: string }>('post', `/health/students/${childId}/vaccinations/`, {
      vaccine_name: VACCINE, dose_number: 2, due_date: isoDate(-10),
    }))!.id
  } catch (e) {
    skipReason = `Setup failed: ${String(e).split('\n')[0]}`
  }
})

test.afterAll(async () => {
  if (sharedId) await adminSend('delete', `/conduct/entries/${sharedId}/`).catch(() => undefined)
  if (privateId) await adminSend('delete', `/conduct/entries/${privateId}/`).catch(() => undefined)
  if (vaccineId && childId) {
    await adminSend('delete', `/health/students/${childId}/vaccinations/?id=${vaccineId}`).catch(() => undefined)
  }
})
test.beforeEach(() => {
  test.skip(skipReason !== '', skipReason)
})

test.describe('19 parent health and behaviour', () => {
  test('parent sees the shared note only, never the private one', async ({ open }) => {
    const { page } = await open('parent', rec)
    await goto(page, `/parent/child/${childId}`)
    await expectHealthy(page, 'child page')
    await expect.soft(page.getByRole('link', { name: /Behaviour & notes/ })).toBeVisible()
    await expect.soft(page.getByRole('link', { name: /Vaccinations/ })).toBeVisible()
    await rec.snap(page, 'child-page-links')

    await goto(page, `/parent/child/${childId}/behaviour`)
    await expectHealthy(page, 'behaviour page')
    await rec.step('shared entry visible, private hidden', async () => {
      await expect(text(page, SHARED)).toBeVisible()
      await expect.soft(text(page, 'Well done!')).toBeVisible()
      await expect.soft(page.getByText(PRIVATE)).toHaveCount(0)
      await expect.soft(page.getByText(SECRET)).toHaveCount(0)
      const body = (await page.locator('body').innerText()).toString()
      expect.soft(body.includes(SECRET), 'secret private note must not appear').toBe(false)
    })
    await rec.snap(page, 'behaviour')

    await rec.step('API payload carries no private fields', async () => {
      const rows = await apiGet<Record<string, unknown>[]>('parent', `/conduct/my-children/${childId}/`)
      const json = JSON.stringify(rows)
      expect(json).not.toContain(SECRET)
      expect(json).not.toContain('private_notes')
      expect(json).not.toContain(PRIVATE)
    })
  })

  test('parent sees the vaccine with its status and the privacy note', async ({ open }) => {
    const { page } = await open('parent', rec)
    await goto(page, `/parent/child/${childId}/vaccinations`)
    await expectHealthy(page, 'vaccinations page')
    await expect.soft(heading(page, /^Vaccinations$/)).toBeVisible()
    await rec.step('vaccine row', async () => {
      const row = page.getByRole('listitem').filter({ hasText: VACCINE })
      await expect(row).toBeVisible()
      await expect.soft(row.getByText('Overdue')).toBeVisible()
      await expect.soft(row.getByText(/Dose 2/)).toBeVisible()
    })
    await expect.soft(text(page, /Only immunisation records are shared here/)).toBeVisible()
    await rec.snap(page, 'vaccinations')
  })

  test('another child id shows a calm message', async ({ open }) => {
    const s = await open('parent', rec)
    s.expectBlocked()
    s.allowed = [401, 403, 404]
    await goto(s.page, '/parent/child/00000000-0000-4000-8000-000000000000/behaviour')
    await expect.soft(text(s.page, /We could not find this child/)).toBeVisible()
    await rec.snap(s.page, 'other-child')
  })
})
