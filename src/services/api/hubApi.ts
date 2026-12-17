/**
 * Notification hub API (kaksha-api, /notifications/hub/, see kaksha-api/notifications/HUB.md).
 *
 * Contract used here (admin = school_admin; staff = school_admin, school_staff, accountant, clerk):
 *   GET|PATCH  settings/                       admin   HubSettings plus nested `hours`
 *   GET|PATCH  policies/  policies/<type>/     admin   `results` + `catalog`; {reset:true} removes an override
 *   GET        usage/?period=YYYY-MM           admin
 *   GET        health/                         admin   (added by the API in parallel; shape normalised below)
 *   GET        events/?student=<id>            admin / class teacher: timeline with deliveries
 *   GET        deliveries/?status=&channel=&event_type=   admin (added by the API in parallel)
 *   POST       deliveries/<id>/acknowledge/    staff
 *   GET|POST   call-tasks/ ... claim|complete|reassign
 *   GET|PATCH  me/preferences/                 parent
 *   POST       test-send/                      admin (to the admin's own profile phone)
 *   GET|POST   ack/<token>/                    public: GET never acknowledges, POST does (404 bad, 410 expired/used)
 *
 * Message bodies and full phone numbers are never part of the delivery types here on purpose.
 */
import axios from 'axios'
import { maskPhone } from '../../lib/hubMasking'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const HUB = `${API_BASE_URL}/notifications/hub`

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type HubChannel = 'in_app' | 'push' | 'whatsapp' | 'sms' | 'voice'
export const HUB_CHANNELS: HubChannel[] = ['in_app', 'push', 'whatsapp', 'sms', 'voice']
/** The pseudo channel for "a staff member gets a task to call". */
export const CALL_TASK = 'call_task'
export type TaskRole = 'fee_desk' | 'class_teacher' | 'principal'
export type Severity = 1 | 2 | 3 | 4 | 5
/** Channels that cost money and have caps. */
export type MeteredUsageChannel = 'whatsapp' | 'sms' | 'voice'

// ------------------------------------------------------------------ settings

export interface HubHours {
  /** 0 = Monday .. 6 = Sunday */
  working_weekdays: number[]
  open_time: string
  close_time: string
  timezone: string
  closed_dates: string[]
  message_window_start: string
  message_window_end: string
}

export interface HubSettings {
  enabled: boolean
  daily_cap_per_channel: Partial<Record<HubChannel, number>>
  /** Decimal string in rupees, or null for no cap. */
  monthly_cost_cap: string | null
  alert_threshold_percent: number
  assume_consent_for_transactional: boolean
  /** '' = chosen from the school's region. */
  default_language: string
  hours: HubHours
  /** 'console' and 'mock' only log messages: nothing reaches real phones. */
  provider: string
  languages: Record<string, string>
}

export type HubSettingsPatch = Partial<
  Omit<HubSettings, 'hours' | 'provider' | 'languages'> & { hours: Partial<HubHours> }
>

/** Providers that never reach real phones. */
export const TEST_PROVIDERS = ['console', 'mock']
export function isTestProvider(provider: string | null | undefined): boolean {
  return TEST_PROVIDERS.includes((provider ?? '').toLowerCase())
}

// ------------------------------------------------------------------ policies

export interface LadderStep {
  channels: string[]
  wait_seconds: number
  require_ack: boolean
  repeat?: number
  assign_role?: TaskRole | null
}

export interface PolicyRow {
  event_type: string
  label: string
  default_severity: number
  severity_override: number | null
  severity: number
  enabled: boolean
  calls_allowed: boolean
  customised: boolean
  ladder: LadderStep[]
  default_ladder: LadderStep[]
  custom_ladder: LadderStep[] | null
}

export interface CatalogEntry {
  event_type: string
  label: string
  description: string
  default_severity: number
  min_severity: number
  severities: number[]
  /** Channels this event has a message template for (call_task is always allowed on top). */
  channels: string[]
  audience: string
  task_role: TaskRole
  dedupe_hours: number
  required_payload: string[]
  default_ladders: Record<string, LadderStep[]>
  /** The real message text in each language, filled with example values (from the API's texts, not a copy). */
  previews?: Partial<Record<'en' | 'hi', string>>
}

export interface PoliciesResponse {
  results: PolicyRow[]
  catalog: CatalogEntry[]
}

export interface PolicyPatch {
  enabled?: boolean
  calls_allowed?: boolean
  ladder?: LadderStep[]
  severity_override?: number | null
}

// ------------------------------------------------------------------ usage and health

export interface UsageChannelRow {
  channel: HubChannel
  count: number
  est_cost: string
  daily_cap: number | null
  sent_today: number
  daily_percent_used: number | null
}

export interface HubUsage {
  period: string
  channels: UsageChannelRow[]
  by_event: { event_type: string | null; channel: string; count: number; est_cost: string }[]
  total_est_cost: string
  monthly_cost_cap: string | null
  monthly_percent_used: number | null
  alert_threshold_percent: number
}

export interface HubHealth {
  provider: string | null
  /** True when the API says messages only go to test numbers. */
  testMode: boolean | null
  templates: { approved: number; pending: number; rejected: number; total: number } | null
  lastWorkerRun: string | null
  queueDepth: number | null
  failures: number | null
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

/** The health endpoint is new: accept the likely spellings and never throw on a missing field. */
export function normalizeHealth(raw: unknown): HubHealth {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const t = (r.templates && typeof r.templates === 'object' ? r.templates : null) as Record<string, unknown> | null
  const approved = num(t?.approved) ?? num(r.templates_approved)
  const pending = num(t?.pending) ?? num(r.templates_pending)
  const rejected = num(t?.rejected) ?? num(r.templates_rejected)
  const hasTemplates = approved !== null || pending !== null || rejected !== null
  const q = r.queue && typeof r.queue === 'object' ? (r.queue as Record<string, unknown>) : null
  const worker = r.worker && typeof r.worker === 'object' ? (r.worker as Record<string, unknown>) : null
  const failures = r.failures && typeof r.failures === 'object' ? (r.failures as Record<string, unknown>) : null
  return {
    provider: str(r.provider),
    testMode: typeof r.test_mode === 'boolean' ? r.test_mode : null,
    templates: hasTemplates
      ? {
          approved: approved ?? 0,
          pending: pending ?? 0,
          rejected: rejected ?? 0,
          total: num(t?.total) ?? (approved ?? 0) + (pending ?? 0) + (rejected ?? 0),
        }
      : null,
    lastWorkerRun:
      str(r.last_worker_run) ?? str(r.last_run_at) ?? str(r.worker_last_run) ?? str(worker?.last_run_at) ?? str(worker?.last_run),
    queueDepth: num(r.queue_depth) ?? num(q?.depth) ?? num(q?.pending),
    failures:
      num(r.failures_24h) ?? num(r.failed_24h) ?? num(r.failures_last_24h) ?? num(r.recent_failures) ?? num(failures?.last_24h) ?? num(failures?.count),
  }
}

// ------------------------------------------------------------------ events and deliveries

export type DeliveryStatus =
  | 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'skipped' | 'held' | 'acknowledged'
export const DELIVERY_STATUSES: DeliveryStatus[] = [
  'queued', 'held', 'sent', 'delivered', 'read', 'acknowledged', 'failed', 'skipped',
]

export interface HubDelivery {
  id: string
  channel: HubChannel
  status: DeliveryStatus | string
  language?: string
  /** Already masked by the API (******3210). Passed through maskPhone again before display. */
  contact_masked: string
  guardian: string | null
  error_code: string
  attempt: number
  ladder_step: number
  scheduled_for?: string | null
  sent_at: string | null
  delivered_at?: string | null
  read_at?: string | null
  acknowledged_at?: string | null
  escalate_after: string | null
}

export interface HubEvent {
  id: string
  event_type: string
  severity: number
  source?: string
  student: string | null
  created_at: string
  acknowledged_at: string | null
  acknowledged_via: string
  deliveries: HubDelivery[]
}

/** One row of the school-wide delivery log (GET deliveries/). */
export interface DeliveryLogRow extends HubDelivery {
  event_type?: string | null
  severity?: number | null
  event?: string | null
  student?: string | null
  student_name?: string | null
  created_at?: string | null
}

export interface DeliveryFilters {
  status?: string
  channel?: string
  event_type?: string
}

// ------------------------------------------------------------------ call tasks

export type CallTaskStatus = 'open' | 'in_progress' | 'done' | 'cancelled'
/** The five outcomes staff choose from. 'unreachable' only appears on older, already-closed tasks. */
export type CallOutcome = 'reached' | 'no_answer' | 'wrong_number' | 'promised_to_pay' | 'other' | 'unreachable'

export interface CallContact {
  name?: string
  phone?: string
  relation?: string
}

export interface CallTask {
  id: string
  status: CallTaskStatus
  reason: string
  assigned_role: TaskRole | ''
  assigned_to: number | null
  student: string | null
  /** First name only. */
  student_name: string | null
  guardian_name: string
  /** Masked ('******3210') until revealCallTask is called. */
  guardian_phone: string
  contacts: CallContact[]
  phone_masked?: boolean
  due_at: string | null
  notes: string
  outcome: CallOutcome | ''
  completed_at: string | null
  created_at: string
  event_type: string | null
  severity: number | null
}

// ------------------------------------------------------------------ guardian preferences

export type ConsentState = 'opted_in' | 'opted_out' | 'unknown'

export interface MyPreferences {
  language: string
  preferred_channels: string[]
  effective_language: string
  consents: Partial<Record<HubChannel, ConsentState | string>>
  languages: Record<string, string>
}

export interface MyPreferencesPatch {
  language?: string
  preferred_channels?: string[]
  consents?: Partial<Record<HubChannel, 'opted_in' | 'opted_out'>>
}

// ------------------------------------------------------------------ test send

export interface TestSendResult {
  ok: boolean
  error?: string
  masked_to?: string
}

// ------------------------------------------------------------------ errors

/** Flattens any DRF error body ({detail}, {field: [msg]}, {errors: [..] | {type: [..]}}) into messages. */
export function hubErrorMessages(err: unknown): string[] {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  const out: string[] = []
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      if (v.trim()) {out.push(v)}
    } else if (Array.isArray(v)) {
      v.forEach(walk)
    } else if (v && typeof v === 'object') {
      Object.values(v as Record<string, unknown>).forEach(walk)
    }
  }
  if (data && typeof data === 'object') {
    const body = data as Record<string, unknown>
    if (body.errors !== undefined) {
      walk(body.errors)
      // {detail: 'Invalid policy.'} adds nothing once the reasons are known
      return Array.from(new Set(out))
    }
    walk(body)
  }
  return Array.from(new Set(out))
}

export function hubErrorStatus(err: unknown): number | null {
  const s = (err as { response?: { status?: number } })?.response?.status
  return typeof s === 'number' ? s : null
}

// ------------------------------------------------------------------ client

const get = async <T>(path: string, params?: Record<string, unknown>): Promise<T> =>
  (await axios.get<T>(`${HUB}/${path}`, { headers: headers(), params })).data
const post = async <T>(path: string, body?: unknown): Promise<T> =>
  (await axios.post<T>(`${HUB}/${path}`, body ?? {}, { headers: headers() })).data
const patch = async <T>(path: string, body: unknown): Promise<T> =>
  (await axios.patch<T>(`${HUB}/${path}`, body, { headers: headers() })).data

function listOf<T>(data: { results?: T[] } | T[] | null | undefined): T[] {
  if (Array.isArray(data)) {return data}
  return data?.results ?? []
}

export const hubApi = {
  getSettings: () => get<HubSettings>('settings/'),
  patchSettings: (body: HubSettingsPatch) => patch<HubSettings>('settings/', body),

  getPolicies: () => get<PoliciesResponse>('policies/'),
  patchPolicy: (eventType: string, body: PolicyPatch) =>
    patch<PolicyRow>(`policies/${encodeURIComponent(eventType)}/`, body),
  resetPolicy: (eventType: string) =>
    patch<PolicyRow>(`policies/${encodeURIComponent(eventType)}/`, { reset: true }),

  getUsage: (period?: string) => get<HubUsage>('usage/', period ? { period } : undefined),
  getHealth: async () => normalizeHealth(await get<unknown>('health/')),

  listEvents: async (studentId: string): Promise<HubEvent[]> =>
    listOf(await get<{ results: HubEvent[] }>('events/', { student: studentId })),
  listDeliveries: async (filters: DeliveryFilters = {}): Promise<DeliveryLogRow[]> => {
    const params: Record<string, string> = {}
    ;(['status', 'channel', 'event_type'] as const).forEach((k) => {
      if (filters[k]) {params[k] = filters[k] as string}
    })
    const rows = listOf(await get<{ results: DeliveryLogRow[] }>('deliveries/', params))
    // Defence in depth: whatever the API sends, only a masked contact reaches the screen.
    return rows.map((r) => ({ ...r, contact_masked: maskPhone(r.contact_masked) }))
  },
  acknowledgeDelivery: (id: string) =>
    post<{ acknowledged: boolean; changed: boolean }>(`deliveries/${id}/acknowledge/`),

  listCallTasks: async (params: { status?: string; mine?: boolean } = {}): Promise<CallTask[]> => {
    const q: Record<string, string> = {}
    if (params.status) {q.status = params.status}
    if (params.mine) {q.mine = '1'}
    return listOf(await get<{ results: CallTask[] }>('call-tasks/', q))
  },
  claimCallTask: (id: string) => post<CallTask>(`call-tasks/${id}/claim/`),
  completeCallTask: (id: string, body: { notes: string; outcome: CallOutcome }) =>
    post<CallTask>(`call-tasks/${id}/complete/`, body),
  /** The full number(s) of an open task, for the person about to call. Every call is audited by the API. */
  revealCallTask: (id: string) =>
    post<{ id: string; guardian_phone: string; contacts: CallContact[] }>(`call-tasks/${id}/reveal/`),
  reassignCallTask: (id: string, assignedTo: number) =>
    post<CallTask>(`call-tasks/${id}/reassign/`, { assigned_to: assignedTo }),

  getMyPreferences: () => get<MyPreferences>('me/preferences/'),
  patchMyPreferences: (body: MyPreferencesPatch) => patch<MyPreferences>('me/preferences/', body),

  /** 200 with {ok:true}, or an error: 400 {detail} (no phone) / 502 {ok:false,error}. */
  testSend: (channel: 'whatsapp' | 'sms' | 'voice') => post<TestSendResult>('test-send/', { channel }),
}

// ------------------------------------------------------------------ public acknowledgement

export type AckState = 'ready' | 'invalid' | 'expired' | 'used' | 'error'

export interface AckInfo {
  state: AckState
  /** Only when the API tells us (JSON on GET); never required. */
  childFirstName: string | null
  schoolName: string | null
}

/** No auth, no tenant header interceptors: the link itself is the credential. */
const publicHttp = axios.create({ timeout: 20_000 })

const ackUrl = (token: string) => `${HUB}/ack/${encodeURIComponent(token)}/`

function asText(data: unknown): string {
  if (typeof data === 'string') {return data}
  try {
    return JSON.stringify(data ?? '')
  } catch {
    return ''
  }
}

/** 410 means expired OR already used; the API says which in its body. */
function goneState(data: unknown): 'expired' | 'used' {
  const text = asText(data).toLowerCase()
  if (/already|used|confirmed/.test(text)) {return 'used'}
  return 'expired'
}

export const ackApi = {
  /** Looks the link up. This must never acknowledge: the API's GET only shows the confirm page. */
  async lookup(token: string): Promise<AckInfo> {
    const none = { childFirstName: null, schoolName: null }
    try {
      const res = await publicHttp.get(ackUrl(token), {
        headers: { Accept: 'application/json, text/html;q=0.8' },
        validateStatus: () => true,
      })
      if (res.status === 200) {
        const d = res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {}
        const state = d.state
        if (state === 'expired' || state === 'used' || state === 'invalid') {
          return { state, childFirstName: null, schoolName: null }
        }
        return {
          state: 'ready',
          childFirstName: str(d.child_first_name) ?? str(d.student_first_name),
          schoolName: str(d.school_name) ?? str(d.school),
        }
      }
      if (res.status === 404) {return { state: 'invalid', ...none }}
      if (res.status === 410) {return { state: goneState(res.data), ...none }}
      return { state: 'error', ...none }
    } catch {
      return { state: 'error', ...none }
    }
  },
  /** Acknowledges (one time). Resolves to the resulting state: 'ready' means acknowledged now. */
  async confirm(token: string): Promise<AckState> {
    try {
      const res = await publicHttp.post(ackUrl(token), {}, {
        headers: { Accept: 'application/json' },
        validateStatus: () => true,
      })
      if (res.status === 200) {return 'ready'}
      if (res.status === 404) {return 'invalid'}
      if (res.status === 410) {return goneState(res.data)}
      return 'error'
    } catch {
      return 'error'
    }
  },
}
