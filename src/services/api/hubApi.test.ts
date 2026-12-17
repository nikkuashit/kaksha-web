import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../../test-utils/mocks/server'
import { ackApi, hubApi, hubErrorMessages, hubErrorStatus, isTestProvider, normalizeHealth } from './hubApi'

const BASE = 'http://localhost:8000/notifications/hub'

describe('normalizeHealth', () => {
  it('reads the nested shape', () => {
    const h = normalizeHealth({
      provider: 'mock', test_mode: true,
      templates: { approved: 8, pending: 2, rejected: 1 },
      last_worker_run: '2026-12-16T09:30:00Z', queue_depth: 4, failures_24h: 2,
    })
    expect(h).toEqual({
      provider: 'mock', testMode: true, templates: { approved: 8, pending: 2, rejected: 1, total: 11 },
      lastWorkerRun: '2026-12-16T09:30:00Z', queueDepth: 4, failures: 2,
    })
  })
  it('accepts flat and alternative spellings', () => {
    const h = normalizeHealth({ templates_approved: 3, templates_pending: 0, worker: { last_run_at: 'x' }, queue: { depth: 9 }, failures: { last_24h: 1 } })
    expect(h.templates).toEqual({ approved: 3, pending: 0, rejected: 0, total: 3 })
    expect(h.lastWorkerRun).toBe('x')
    expect(h.queueDepth).toBe(9)
    expect(h.failures).toBe(1)
  })
  it('never throws and reports unknowns as null', () => {
    for (const raw of [null, undefined, 'x', 5, {}, []]) {
      expect(normalizeHealth(raw)).toEqual({ provider: null, testMode: null, templates: null, lastWorkerRun: null, queueDepth: null, failures: null })
    }
  })
})

describe('error helpers', () => {
  const err = (status: number, data: unknown) => ({ response: { status, data } })
  it('flattens detail, field and guardrail errors', () => {
    expect(hubErrorMessages(err(400, { detail: 'Invalid policy.', errors: ['A critical event cannot be switched off.'] }))).toEqual([
      'A critical event cannot be switched off.',
    ])
    expect(hubErrorMessages(err(400, { detail: 'Invalid policy.', errors: { fee_overdue: ['a', 'b'] } }))).toEqual(['a', 'b'])
    expect(hubErrorMessages(err(400, { hours: { timezone: ['Unknown time zone.'] } }))).toEqual(['Unknown time zone.'])
    expect(hubErrorMessages(err(400, { detail: 'Notes are required.', notes: ['This field is required.'] }))).toEqual(['Notes are required.', 'This field is required.'])
    expect(hubErrorMessages(new Error('x'))).toEqual([])
    expect(hubErrorStatus(err(403, {}))).toBe(403)
    expect(hubErrorStatus(new Error('x'))).toBeNull()
  })
  it('knows which providers only log', () => {
    expect(isTestProvider('console')).toBe(true)
    expect(isTestProvider('MOCK')).toBe(true)
    expect(isTestProvider('aggregator')).toBe(false)
    expect(isTestProvider(undefined)).toBe(false)
  })
})

describe('hubApi', () => {
  it('sends the bearer token and patches only what it is given', async () => {
    localStorage.setItem('token', 'tok')
    let auth = ''
    let body: unknown
    server.use(http.patch(`${BASE}/settings/`, async ({ request }) => {
      auth = request.headers.get('Authorization') ?? ''
      body = await request.json()
      return HttpResponse.json({ enabled: true })
    }))
    await hubApi.patchSettings({ enabled: true })
    expect(auth).toBe('Bearer tok')
    expect(body).toEqual({ enabled: true })
  })

  it('patches a policy by event type and resets with {reset:true}', async () => {
    const seen: { url: string; body: unknown }[] = []
    server.use(http.patch(`${BASE}/policies/:type/`, async ({ request, params }) => {
      seen.push({ url: String(params.type), body: await request.json() })
      return HttpResponse.json({})
    }))
    await hubApi.patchPolicy('fee_due_soon', { enabled: false })
    await hubApi.resetPolicy('fee_due_soon')
    expect(seen).toEqual([
      { url: 'fee_due_soon', body: { enabled: false } },
      { url: 'fee_due_soon', body: { reset: true } },
    ])
  })

  it('asks for events of one student and for the delivery log with only the chosen filters', async () => {
    const urls: string[] = []
    server.use(
      http.get(`${BASE}/events/`, ({ request }) => { urls.push(request.url); return HttpResponse.json({ results: [] }) }),
      http.get(`${BASE}/deliveries/`, ({ request }) => {
        urls.push(request.url)
        return HttpResponse.json({ results: [{ id: 'd', channel: 'sms', status: 'sent', contact_masked: '+919876543210', guardian: null, error_code: '', attempt: 1, ladder_step: 0, sent_at: null, escalate_after: null }] })
      }),
    )
    expect(await hubApi.listEvents('stu-1')).toEqual([])
    const rows = await hubApi.listDeliveries({ status: 'failed', channel: '', event_type: 'fee_overdue' })
    expect(urls[0]).toContain('student=stu-1')
    expect(urls[1]).toContain('status=failed')
    expect(urls[1]).toContain('event_type=fee_overdue')
    expect(urls[1]).not.toContain('channel=')
    // even if the server sent a full number, only the masked form comes out
    expect(rows[0].contact_masked).toBe('******3210')
  })

  it('also accepts a bare array for lists', async () => {
    server.use(http.get(`${BASE}/call-tasks/`, () => HttpResponse.json([{ id: 'a' }])))
    expect(await hubApi.listCallTasks()).toHaveLength(1)
  })

  it('calls claim, complete, reassign and test-send with the right bodies', async () => {
    const calls: string[] = []
    server.use(
      http.post(`${BASE}/call-tasks/:id/:action/`, async ({ request, params }) => {
        calls.push(`${String(params.action)} ${JSON.stringify(await request.json())}`)
        return HttpResponse.json({})
      }),
      http.post(`${BASE}/test-send/`, async ({ request }) => {
        calls.push(`test ${JSON.stringify(await request.json())}`)
        return HttpResponse.json({ ok: true, masked_to: '******1234' })
      }),
    )
    await hubApi.claimCallTask('x')
    await hubApi.completeCallTask('x', { notes: 'n', outcome: 'reached' })
    await hubApi.reassignCallTask('x', 4)
    const r = await hubApi.testSend('sms')
    expect(calls).toEqual([
      'claim {}',
      'complete {"notes":"n","outcome":"reached"}',
      'reassign {"assigned_to":4}',
      'test {"channel":"sms"}',
    ])
    expect(r.masked_to).toBe('******1234')
  })

  it('reads and saves the guardian preferences', async () => {
    let body: unknown
    server.use(
      http.get(`${BASE}/me/preferences/`, () => HttpResponse.json({ language: 'hi', consents: {} })),
      http.patch(`${BASE}/me/preferences/`, async ({ request }) => { body = await request.json(); return HttpResponse.json({}) }),
    )
    expect((await hubApi.getMyPreferences()).language).toBe('hi')
    await hubApi.patchMyPreferences({ consents: { sms: 'opted_out' } })
    expect(body).toEqual({ consents: { sms: 'opted_out' } })
  })
})

describe('ackApi (public acknowledgement link)', () => {
  const url = `${BASE}/ack/tok123/`

  it('GET only looks the link up: it never POSTs', async () => {
    let posts = 0
    server.use(
      http.get(url, () => new HttpResponse('<p>Please confirm</p>', { headers: { 'Content-Type': 'text/html' } })),
      http.post(url, () => { posts += 1; return HttpResponse.json({ acknowledged: true }) }),
    )
    const info = await ackApi.lookup('tok123')
    expect(info.state).toBe('ready')
    expect(info.childFirstName).toBeNull()
    expect(posts).toBe(0)
  })

  it('uses the child and school name when the API sends JSON', async () => {
    server.use(http.get(url, () => HttpResponse.json({ child_first_name: 'Aarav', school_name: 'Kaksha School' })))
    expect(await ackApi.lookup('tok123')).toEqual({ state: 'ready', childFirstName: 'Aarav', schoolName: 'Kaksha School' })
  })

  it('maps 404 to invalid, 410 expired/used (by the message), anything else to error', async () => {
    server.use(http.get(url, () => new HttpResponse('<p>This link is not valid.</p>', { status: 404 })))
    expect((await ackApi.lookup('tok123')).state).toBe('invalid')
    server.use(http.get(url, () => new HttpResponse('<p>This link has expired.</p>', { status: 410 })))
    expect((await ackApi.lookup('tok123')).state).toBe('expired')
    server.use(http.get(url, () => new HttpResponse('<p>This was already confirmed. Thank you.</p>', { status: 410 })))
    expect((await ackApi.lookup('tok123')).state).toBe('used')
    server.use(http.get(url, () => new HttpResponse('boom', { status: 500 })))
    expect((await ackApi.lookup('tok123')).state).toBe('error')
    server.use(http.get(url, () => HttpResponse.error()))
    expect((await ackApi.lookup('tok123')).state).toBe('error')
  })

  it('POST acknowledges once and maps the answers', async () => {
    server.use(http.post(url, () => HttpResponse.json({ acknowledged: true })))
    expect(await ackApi.confirm('tok123')).toBe('ready')
    server.use(http.post(url, () => HttpResponse.json({ detail: 'Link used.' }, { status: 410 })))
    expect(await ackApi.confirm('tok123')).toBe('used')
    server.use(http.post(url, () => HttpResponse.json({ detail: 'Link expired.' }, { status: 410 })))
    expect(await ackApi.confirm('tok123')).toBe('expired')
    server.use(http.post(url, () => HttpResponse.json({ detail: 'Link invalid.' }, { status: 404 })))
    expect(await ackApi.confirm('tok123')).toBe('invalid')
    server.use(http.post(url, () => HttpResponse.error()))
    expect(await ackApi.confirm('tok123')).toBe('error')
  })

  it('url-encodes the token and sends no Authorization header', async () => {
    localStorage.setItem('token', 'secret')
    let auth: string | null = 'unset'
    let seen = ''
    server.use(http.get(`${BASE}/ack/:t/`, ({ request, params }) => { auth = request.headers.get('Authorization'); seen = String(params.t); return HttpResponse.json({}) }))
    await ackApi.lookup('a/b c')
    expect(seen).toBe('a/b c')
    expect(auth).toBeNull()
  })
})
