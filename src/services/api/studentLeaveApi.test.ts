import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkLeaveAttachment, inclusiveDays, serverLeaveMessage, studentLeaveApi } from './studentLeaveApi'

describe('studentLeaveApi', () => {
  beforeEach(() => localStorage.setItem('token', 'tok'))
  afterEach(() => vi.restoreAllMocks())

  it('lists with filters, dropping empty ones, and sends the token', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: { count: 0, results: [] } })
    await studentLeaveApi.list({ status: 'pending', student: '', page: 2 })
    const [url, config] = get.mock.calls[0]
    expect(url).toContain('/student-leave/requests/')
    expect(config?.params).toEqual({ status: 'pending', page: 2 })
    expect((config?.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  it('wraps a plain array list', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({ data: [{ id: 'a' }] })
    expect((await studentLeaveApi.list()).results).toHaveLength(1)
  })

  it('applies as JSON without a file and as multipart with one', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { id: 'r' } })
    const base = { student: 's', from_date: '2026-12-12', to_date: '2026-12-12', reason_type: 'sick' as const, reason: '', half_day: false, session: '' as const }
    await studentLeaveApi.apply(base)
    expect(post.mock.calls[0][1]).toEqual(base)
    await studentLeaveApi.apply({ ...base, attachment: new File(['x'], 'n.pdf', { type: 'application/pdf' }) })
    const form = post.mock.calls[1][1] as FormData
    expect(form.get('student')).toBe('s')
    expect(form.get('half_day')).toBe('false')
    expect((form.get('attachment') as File).name).toBe('n.pdf')
  })

  it('cancel / approve / reject / counts hit the right endpoints', async () => {
    const patch = vi.spyOn(axios, 'patch').mockResolvedValue({ data: {} })
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    const get = vi.spyOn(axios, 'get').mockResolvedValueOnce({ data: { count: 4 } }).mockResolvedValueOnce({ data: { results: [{ student_id: 's' }] } })
    await studentLeaveApi.cancel('r1')
    expect(patch.mock.calls[0][0]).toContain('/student-leave/requests/r1/')
    expect(patch.mock.calls[0][1]).toEqual({ status: 'cancelled' })
    await studentLeaveApi.approve('r1', 'ok')
    expect(post.mock.calls[0][0]).toContain('/requests/r1/approve/')
    expect(post.mock.calls[0][1]).toEqual({ note: 'ok' })
    await studentLeaveApi.reject('r1')
    expect(post.mock.calls[1][0]).toContain('/requests/r1/reject/')
    expect(await studentLeaveApi.pendingCount()).toBe(4)
    expect(await studentLeaveApi.childrenSummary()).toEqual([{ student_id: 's' }])
    expect(get.mock.calls[0][0]).toContain('/requests/pending-count/')
    expect(get.mock.calls[1][0]).toContain('/parent/children-summary/')
  })

  it('checks attachments like the server does', () => {
    expect(checkLeaveAttachment(new File(['x'], 'a.PDF'))).toBeNull()
    expect(checkLeaveAttachment(new File(['x'], 'a.png'))).toBeNull()
    expect(checkLeaveAttachment(new File(['x'], 'a.exe'))).toBe('type')
    expect(checkLeaveAttachment(new File(['x'], 'noext'))).toBe('type')
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.pdf')
    expect(checkLeaveAttachment(big)).toBe('size')
  })

  it('counts inclusive days and reads server messages', () => {
    expect(inclusiveDays('2026-12-12', '2026-12-14')).toBe(3)
    expect(inclusiveDays('2026-12-12', '2026-12-12')).toBe(1)
    expect(inclusiveDays('bad', '2026-12-12')).toBe(0)
    const err = Object.assign(new Error('x'), { isAxiosError: true, response: { status: 400, data: { from_date: ['Too early.'] } } })
    expect(serverLeaveMessage(err)).toBe('Too early.')
    expect(serverLeaveMessage(Object.assign(new Error('x'), { isAxiosError: true, response: { status: 500, data: {} } }))).toBeNull()
    expect(serverLeaveMessage(new Error('plain'))).toBeNull()
  })
})
