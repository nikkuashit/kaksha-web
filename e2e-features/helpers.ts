/**
 * Shared helpers for the feature E2E suite.
 *
 * - API login + per-role storage-state cache (/tmp/kaksha-e2e/auth)
 * - a Recorder per feature that collects console errors / failed responses and
 *   writes /tmp/kaksha-e2e/shots/<NN-feature>/issues.json
 * - soft-failing steps so one broken feature never blocks the rest
 */
import {
  test as base,
  expect,
  request as pwRequest,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test'
import * as fs from 'fs'
import * as path from 'path'

export { expect }

export const BASE_URL = process.env.FRONTEND_URL ?? 'http://localhost:5273'
export const API_URL = process.env.API_URL ?? 'http://localhost:8100'
export const ORG_SLUG = process.env.E2E_ORG_SLUG ?? 'demo-academy'
export const PASSWORD = process.env.E2E_PASSWORD ?? 'E2e@12345'

export const ROOT = '/tmp/kaksha-e2e'
export const SHOTS_DIR = path.join(ROOT, 'shots')
export const AUTH_DIR = path.join(ROOT, 'auth')

export const USERS = {
  admin: 'e2e_admin',
  counsellor: 'e2e_counsellor',
  clerk: 'e2e_clerk',
  accountant: 'e2e_accountant',
  nurse: 'e2e_nurse',
  teacher: 'demo_teacher',
  parent: 'demo_parent',
  student: 'demo_student',
  // School-group users. NOT created by any seed: the tester must create them (see README):
  // e2e_owner = owner and e2e_viewer = viewer of the same group, with PASSWORD above.
  groupOwner: 'e2e_owner',
  groupViewer: 'e2e_viewer',
  // Platform admin. NOT created by any seed either (see README): e2e_super with PASSWORD above.
  superAdmin: 'e2e_super',
} as const
export type RoleKey = keyof typeof USERS

/** School-less roles: no X-Org-Slug is sent for them (login and page requests) until they open a school. */
const SCHOOLLESS_ROLES: readonly RoleKey[] = ['groupOwner', 'groupViewer']
export const isSchoolless = (role: RoleKey) => SCHOOLLESS_ROLES.includes(role)

/** Unique suffix so repeated runs do not collide on names/titles. */
export const RUN_ID = String(Date.now()).slice(-7)

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

interface LoginUser {
  role: string
  username: string
  first_name?: string
  last_name?: string
  student_id?: string | number | null
  must_change_password?: boolean
}
interface LoginPayload {
  access: string
  refresh: string
  user: LoginUser
}

const loginCache = new Map<RoleKey, LoginPayload>()

function jwtExp(token: string): number {
  try {
    const part = token.split('.')[1]
    const json = Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    return Number((JSON.parse(json) as { exp?: number }).exp ?? 0)
  } catch {
    return 0
  }
}

async function apiLogin(username: string, schoolless = false): Promise<LoginPayload> {
  const api = await pwRequest.newContext()
  try {
    const res = await api.post(`${API_URL}/auth/login/`, {
      data: { username, password: PASSWORD },
      headers: schoolless ? {} : { 'X-Org-Slug': ORG_SLUG },
    })
    if (!res.ok()) {
      throw new Error(`Login failed for ${username}: HTTP ${res.status()} ${await res.text()}`)
    }
    return (await res.json()) as LoginPayload
  } finally {
    await api.dispose()
  }
}

/**
 * Same keys authService.storeAuthResponse()/persistUser() writes:
 * token, refreshToken, userRole, userName, studentId, mustChangePassword.
 */
function toStorageState(p: LoginPayload) {
  const u = p.user
  const name = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username
  const ls: { name: string; value: string }[] = [
    { name: 'token', value: p.access },
    { name: 'refreshToken', value: p.refresh },
    { name: 'userRole', value: u.role },
    { name: 'userName', value: name },
  ]
  if (u.student_id) ls.push({ name: 'studentId', value: String(u.student_id) })
  if (u.must_change_password) ls.push({ name: 'mustChangePassword', value: 'true' })
  return { cookies: [], origins: [{ origin: new URL(BASE_URL).origin, localStorage: ls }] }
}

/** Logs in through the API (cached on disk) and returns the storage-state file. */
export async function ensureAuth(role: RoleKey): Promise<{ file: string; payload: LoginPayload }> {
  fs.mkdirSync(AUTH_DIR, { recursive: true })
  const username = USERS[role]
  const file = path.join(AUTH_DIR, `${username}.json`)
  const metaFile = path.join(AUTH_DIR, `${username}.login.json`)
  const fresh = !!process.env.E2E_FRESH_AUTH

  const cached = loginCache.get(role)
  if (cached && !fresh && jwtExp(cached.access) > Date.now() / 1000 + 300) {
    return { file, payload: cached }
  }
  if (!fresh && fs.existsSync(file) && fs.existsSync(metaFile)) {
    try {
      const payload = JSON.parse(fs.readFileSync(metaFile, 'utf8')) as LoginPayload
      if (jwtExp(payload.access) > Date.now() / 1000 + 300) {
        loginCache.set(role, payload)
        return { file, payload }
      }
    } catch {
      /* fall through to a fresh login */
    }
  }
  const payload = await apiLogin(username, isSchoolless(role))
  fs.writeFileSync(file, JSON.stringify(toStorageState(payload), null, 2))
  fs.writeFileSync(metaFile, JSON.stringify(payload))
  loginCache.set(role, payload)
  return { file, payload }
}

/** Authenticated JSON GET against the API as the given role. */
export async function apiGet<T = unknown>(
  role: RoleKey,
  apiPath: string,
  params?: Record<string, string | number>
): Promise<T> {
  const { payload } = await ensureAuth(role)
  const api = await pwRequest.newContext()
  try {
    const res = await api.get(`${API_URL}${apiPath}`, {
      params,
      headers: { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG },
    })
    if (!res.ok()) throw new Error(`GET ${apiPath} -> ${res.status()}`)
    return (await res.json()) as T
  } finally {
    await api.dispose()
  }
}

export interface StudentLite {
  id: string
  first_name: string
  last_name: string
  admission_number: string
}

let studentCache: StudentLite | undefined
/** First student visible to the admin. Used wherever a test needs "a student". */
export async function pickStudent(): Promise<StudentLite> {
  if (studentCache) return studentCache
  const data = await apiGet<{ results?: StudentLite[] } | StudentLite[]>('admin', '/academics/students/', {
    page_size: 20,
  })
  const rows = Array.isArray(data) ? data : (data.results ?? [])
  const withName = rows.find((s) => (s.first_name ?? '').trim().length >= 2) ?? rows[0]
  if (!withName) throw new Error('No students found in the seeded org')
  studentCache = withName
  return withName
}

// ---------------------------------------------------------------------------
// Recorder: issues.json + screenshots
// ---------------------------------------------------------------------------

export interface Issue {
  kind: 'console' | 'pageerror' | 'http' | 'requestfailed' | 'step-failed' | 'note' | 'checkbox-stuck' | 'checkbox-blocked' | 'checkbox-label-dead'
  test: string
  role: string
  page: string
  message: string
  status?: number
  method?: string
  url?: string
}

const recorders = new Map<string, Recorder>()

export class Recorder {
  issues: Issue[] = []
  readonly dir: string
  constructor(readonly feature: string) {
    this.dir = path.join(SHOTS_DIR, feature)
    fs.mkdirSync(this.dir, { recursive: true })
  }
  add(issue: Issue) {
    this.issues.push(issue)
  }
  flush() {
    fs.mkdirSync(this.dir, { recursive: true })
    fs.writeFileSync(path.join(this.dir, 'issues.json'), JSON.stringify(this.issues, null, 2))
  }
  /** Full-page screenshot to <dir>/<state>.png. Never throws. */
  async snap(page: Page, state: string) {
    const file = path.join(this.dir, `${state.replace(/[^\w.-]+/g, '-')}.png`)
    try {
      await page.screenshot({ path: file, fullPage: true, timeout: 20_000 })
    } catch (e) {
      this.add({
        kind: 'note', test: currentTestTitle(), role: '', page: safeUrl(page),
        message: `screenshot ${state} failed: ${errMsg(e)}`,
      })
    }
  }
  /** A step that never throws: failures become soft expect failures plus an issue entry. */
  async step<T>(name: string, fn: () => Promise<T>): Promise<T | undefined> {
    try {
      return await base.step(name, fn)
    } catch (e) {
      this.add({ kind: 'step-failed', test: currentTestTitle(), role: '', page: '', message: `${name}: ${errMsg(e)}` })
      expect.soft(false, `STEP FAILED: ${name} -> ${errMsg(e).split('\n').filter(Boolean).slice(0, 7).join(' | ')}`).toBe(true)
      return undefined
    }
  }
}

/** One Recorder per feature folder; created fresh per run. */
export function getRecorder(feature: string): Recorder {
  let r = recorders.get(feature)
  if (!r) {
    r = new Recorder(feature)
    recorders.set(feature, r)
  }
  return r
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}
function currentTestTitle(): string {
  try {
    return base.info().title
  } catch {
    return ''
  }
}
function safeUrl(page: Page): string {
  try {
    return page.url()
  } catch {
    return ''
  }
}

// ---------------------------------------------------------------------------
// Session (context + page + listeners)
// ---------------------------------------------------------------------------

export interface Session {
  role: RoleKey
  ctx: BrowserContext
  page: Page
  rec: Recorder
  /** HTTP statuses that are expected right now and must not be recorded as issues. */
  allowed: number[]
  /** Call before visiting a page the role is not allowed to use (401/403 are expected). */
  expectBlocked(): void
  expectOpen(): void
}

function watch(s: Session, page: Page) {
  const add = (issue: Omit<Issue, 'test' | 'role' | 'page'>) =>
    s.rec.add({ ...issue, test: currentTestTitle(), role: s.role, page: safeUrl(page) })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const text = m.text()
    // Browser echo of a failed request; the response listener below records the real status.
    if (s.allowed.some((st) => text.includes(`status of ${st}`))) return
    add({ kind: 'console', message: text.slice(0, 600), url: m.location().url })
  })
  page.on('pageerror', (e) => add({ kind: 'pageerror', message: String(e.message ?? e).slice(0, 600) }))
  page.on('response', (r) => {
    const status = r.status()
    if (status < 400 || s.allowed.includes(status)) return
    add({ kind: 'http', message: `${status} ${r.request().method()} ${r.url()}`, status, method: r.request().method(), url: r.url() })
  })
  page.on('requestfailed', (r) => {
    const failure = r.failure()?.errorText ?? ''
    if (/ERR_ABORTED|cancel/i.test(failure)) return
    add({ kind: 'requestfailed', message: `${r.method()} ${r.url()} ${failure}`, method: r.method(), url: r.url() })
  })
}

/** E2E_VIEWPORT=390x844 runs every spec as on a phone (touch, mobile mode); the default is a 1440x900 desktop. */
export function viewportFromEnv(): { width: number; height: number; phone: boolean } {
  const m = /^(\d{3,4})x(\d{3,4})$/.exec(process.env.E2E_VIEWPORT ?? '')
  if (!m) return { width: 1440, height: 900, phone: false }
  const width = Number(m[1])
  return { width, height: Number(m[2]), phone: width < 600 }
}

export async function openSession(browser: Browser, role: RoleKey, rec: Recorder): Promise<Session> {
  const { file } = await ensureAuth(role)
  const vp = viewportFromEnv()
  const ctx = await browser.newContext({
    storageState: file,
    viewport: { width: vp.width, height: vp.height },
    ...(vp.phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
    baseURL: BASE_URL,
    acceptDownloads: true,
  })
  ctx.setDefaultTimeout(15_000)
  ctx.setDefaultNavigationTimeout(30_000)

  // The app derives the tenant from VITE_DEV_ORG_SLUG / hostname. If that is not
  // baked into the running build, make sure the API still sees the demo org.
  if (process.env.E2E_NO_ORG_HEADER !== '1' && !isSchoolless(role)) {
    const apiOrigin = new URL(API_URL).origin
    await ctx.route(
      (url) => url.origin === apiOrigin,
      async (route) => {
        const headers = route.request().headers()
        if (!headers['x-org-slug']) headers['x-org-slug'] = ORG_SLUG
        await route.continue({ headers })
      }
    )
  }

  const page = await ctx.newPage()
  const s: Session = {
    role, ctx, page, rec, allowed: [],
    expectBlocked() { this.allowed = [401, 403] },
    expectOpen() { this.allowed = [] },
  }
  watch(s, page)
  return s
}

export const test = base.extend<{ open: (role: RoleKey, rec: Recorder) => Promise<Session> }>({
  open: async ({ browser }, use) => {
    const sessions: Session[] = []
    await use(async (role, rec) => {
      const s = await openSession(browser, role, rec)
      sessions.push(s)
      return s
    })
    for (const s of sessions) await s.ctx.close().catch(() => undefined)
  },
})

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------

/** Lets in-flight requests finish without ever failing the test. */
export async function settle(page: Page, ms = 400) {
  await page.waitForLoadState('domcontentloaded').catch(() => undefined)
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined)
  await page.waitForTimeout(ms)
}

export async function goto(page: Page, url: string) {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await settle(page)
}

/**
 * Soft checks that the page rendered: no error boundary, no error toast, not blank.
 */
export async function expectHealthy(page: Page, what: string) {
  await expect.soft(page.getByText(/something went wrong/i), `${what}: error boundary text`).toHaveCount(0)
  await expect
    .soft(page.locator('[data-sonner-toast][data-type="error"]'), `${what}: error toast visible`)
    .toHaveCount(0)
  const len = await page
    .evaluate(() => ((document.querySelector('main') as HTMLElement | null) ?? document.body).innerText.trim().length)
    .catch(() => 0)
  expect.soft(len, `${what}: page content looks blank`).toBeGreaterThan(20)
}

export function heading(page: Page, name: RegExp | string): Locator {
  return page.getByRole('heading', { name }).first()
}

/** Visible text anywhere on the page (first match). */
export function text(page: Page, re: RegExp | string): Locator {
  return page.getByText(re).first()
}

export function toast(page: Page, re: RegExp | string): Locator {
  return page.locator('[data-sonner-toast]').filter({ hasText: re }).first()
}

/** Picks the first real option (index >= 1 when a placeholder exists) of a native select. */
export async function pickFirstOption(select: Locator, minOptions = 2) {
  await expect
    .poll(async () => await select.locator('option').count(), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(minOptions)
  await select.selectOption({ index: 1 })
}

export function isoDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Waits for a browser download triggered by `action`; resolves to null if none arrives. */
export async function captureDownload(page: Page, rec: Recorder, name: string, action: () => Promise<unknown>) {
  try {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), action()])
    const target = path.join(rec.dir, `${name}-${dl.suggestedFilename()}`)
    await dl.saveAs(target)
    return { filename: dl.suggestedFilename(), file: target }
  } catch {
    return null
  }
}
