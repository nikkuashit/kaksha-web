import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { studentImportService, importErrorMessage } from './studentImportApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('studentImportService', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tkn')
  })

  it('downloads the template as a blob with the format param and bearer header', async () => {
    const blob = new Blob(['x'])
    mocked.get.mockResolvedValue({ data: blob })
    expect(await studentImportService.downloadTemplate('csv')).toBe(blob)
    const [url, cfg] = mocked.get.mock.calls[0]
    expect(url).toContain('/academics/student-imports/template/')
    expect(cfg).toMatchObject({ params: { format: 'csv' }, responseType: 'blob', headers: { Authorization: 'Bearer tkn' } })
  })

  it('uploads the file as multipart for preview', async () => {
    mocked.post.mockResolvedValue({ data: { token: 't', rows: [], summary: {} } })
    const file = new File(['a'], 's.csv')
    await studentImportService.preview(file, { updateExisting: true })
    const [url, body] = mocked.post.mock.calls[0]
    expect(url).toContain('/student-imports/preview/')
    expect((body as FormData).get('file')).toBeInstanceOf(File)
    expect((body as FormData).get('update_existing')).toBe('true')
  })

  it('commits with the token and dry_run flag', async () => {
    mocked.post.mockResolvedValue({ data: { summary: {} } })
    await studentImportService.commit('tok', { dryRun: true })
    const [url, body] = mocked.post.mock.calls[0]
    expect(url).toContain('/student-imports/commit/')
    expect((body as FormData).get('token')).toBe('tok')
    expect((body as FormData).get('dry_run')).toBe('true')
  })

  it('lists jobs', async () => {
    mocked.get.mockResolvedValue({ data: { count: 0, results: [] } })
    await studentImportService.listJobs(2)
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { page: 2 } })
  })

  it('prefers the API error message', () => {
    mocked.isAxiosError.mockReturnValue(true)
    expect(importErrorMessage({ response: { status: 400, data: { error: 'Missing required column(s): grade.' } } })).toBe(
      'Missing required column(s): grade.'
    )
    expect(importErrorMessage({ response: { status: 403, data: {} } })).toContain('administrators')
  })

  const chunk = (over: object) => ({ data: { rows: [{ row: 2 }], done: false, next_offset: 2, offset: 0, total: 3,
    token: 'tok2', credentials_csv: 'h\r\n', credentials_filename: 'f.csv', summary: {}, ...over } })

  it('commitAll loops chunks, passes offsets and concatenates the credentials csv', async () => {
    mocked.post
      .mockResolvedValueOnce(chunk({}))
      .mockResolvedValueOnce(chunk({ done: true, offset: 2, next_offset: 3, token: null, credentials_csv: 'r1\r\n', credentials_filename: null }))
    const progress = vi.fn()
    const out = await studentImportService.commitAll('tok', { limit: 2, onProgress: progress })
    const bodies = mocked.post.mock.calls.map((c) => c[1] as FormData)
    expect([bodies[0].get('offset'), bodies[0].get('limit'), bodies[1].get('offset'), bodies[1].get('token')]).toEqual(['0', '2', '2', 'tok2'])
    expect(out.credentialsCsv).toBe('h\r\nr1\r\n')
    expect(out.filename).toBe('f.csv')
    expect(out.rows).toHaveLength(2)
    expect(out.cancelled).toBe(false)
    expect(progress).toHaveBeenCalledTimes(2)
  })

  it('commitAll stops between chunks when asked and keeps what was done', async () => {
    mocked.post.mockResolvedValue(chunk({}))
    const out = await studentImportService.commitAll('tok', { shouldStop: () => true })
    expect(mocked.post).toHaveBeenCalledTimes(1)
    expect(out.cancelled).toBe(true)
    expect(out.credentialsCsv).toBe('h\r\n')
  })

  it('commitAll returns earlier chunks when a later one fails', async () => {
    const boom = new Error('network')
    mocked.post.mockResolvedValueOnce(chunk({})).mockRejectedValueOnce(boom)
    const out = await studentImportService.commitAll('tok')
    expect(out.error).toBe(boom)
    expect(out.credentialsCsv).toBe('h\r\n')
    expect(out.last?.next_offset).toBe(2)
  })
})
