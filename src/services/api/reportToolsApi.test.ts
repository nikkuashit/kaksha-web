import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { isJobActive, reportToolsApi, reportToolsError } from './reportToolsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('reportToolsApi', () => {
  beforeEach(() => { vi.resetAllMocks(); localStorage.setItem('token', 'tok') })

  it('drops empty filters and sends the bearer token', async () => {
    mocked.get.mockResolvedValue({ data: { results: [] } })
    await reportToolsApi.getAbsence({ date_from: '2026-01-01', section: '', threshold_percent: '' })
    const [url, cfg] = mocked.get.mock.calls[0]
    expect(url).toContain('/report-tools/absentee/')
    expect(cfg?.params).toEqual({ date_from: '2026-01-01' })
    expect((cfg?.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })

  it('exports an absence report with the watermark option', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'j1', status: 'done' } })
    const job = await reportToolsApi.exportAbsence('pdf', { date_from: '2026-01-01' }, { enabled: true, text: 'CONFIDENTIAL' })
    expect(job.id).toBe('j1')
    expect(mocked.post.mock.calls[0][0]).toContain('/report-tools/absentee/export/')
    expect(mocked.post.mock.calls[0][1]).toEqual({
      format: 'pdf', filters: { date_from: '2026-01-01' }, watermark: { enabled: true, text: 'CONFIDENTIAL' },
    })
  })

  it('exports a saved list by id, or an unsaved definition', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await reportToolsApi.exportList({ list_id: 'L1' }, 'csv', { enabled: false })
    expect(mocked.post.mock.calls[0][1]).toMatchObject({ list_id: 'L1', format: 'csv' })
    await reportToolsApi.exportList({ entity: 'students', columns: ['name'], filters: {} }, 'excel', { enabled: false }, 'Roll')
    expect(mocked.post.mock.calls[1][1]).toMatchObject({ entity: 'students', title: 'Roll' })
  })

  it('accepts a plain array or a paginated envelope for lists', async () => {
    mocked.get.mockResolvedValueOnce({ data: [{ id: '1' }] }).mockResolvedValueOnce({ data: { results: [{ id: '2' }] } })
    expect((await reportToolsApi.listJobs())[0].id).toBe('1')
    expect((await reportToolsApi.listJobs())[0].id).toBe('2')
  })

  it('reads active banners and retries a job', async () => {
    mocked.get.mockResolvedValue({ data: { results: [{ id: 'b', message: 'Hi', level: 'info', dismissible: true, ends_at: null }] } })
    expect((await reportToolsApi.getActiveBanners())[0].message).toBe('Hi')
    mocked.post.mockResolvedValue({ data: { id: 'j', status: 'queued' } })
    await reportToolsApi.retryJob('j')
    expect(mocked.post.mock.calls[0][0]).toContain('/report-tools/jobs/j/retry/')
  })

  it('turns API errors into one sentence', () => {
    expect(reportToolsError({ response: { data: { detail: 'Unknown column' } } })).toBe('Unknown column')
    expect(reportToolsError({ response: { data: { format: ['bad format'] } } })).toBe('bad format')
    expect(reportToolsError(new Error('x'), 'fallback')).toBe('fallback')
  })

  it('knows which jobs are still moving', () => {
    expect(isJobActive({ status: 'queued' })).toBe(true)
    expect(isJobActive({ status: 'running' })).toBe(true)
    expect(isJobActive({ status: 'done' })).toBe(false)
    expect(isJobActive({ status: 'failed' })).toBe(false)
  })
})
