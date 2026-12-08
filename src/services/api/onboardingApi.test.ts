import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { onboardingService } from './onboardingApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('onboardingService', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tkn')
  })

  it('lists datasets from the datasets key', async () => {
    mocked.get.mockResolvedValue({ data: { datasets: [{ key: 'academic_year' }] } })
    const out = await onboardingService.listDatasets()
    expect(out[0].key).toBe('academic_year')
    expect(mocked.get.mock.calls[0][0]).toContain('/onboarding/datasets/')
  })

  it('downloads the workbook for chosen datasets as a blob with bearer header', async () => {
    const blob = new Blob(['x'])
    mocked.get.mockResolvedValue({ data: blob })
    expect(await onboardingService.downloadWorkbook(['a', 'b'])).toBe(blob)
    const [url, cfg] = mocked.get.mock.calls[0]
    expect(url).toContain('/onboarding/template/')
    expect(cfg).toMatchObject({ params: { datasets: 'a,b' }, responseType: 'blob', headers: { Authorization: 'Bearer tkn' } })
  })

  it('downloads one dataset template with file_format', async () => {
    mocked.get.mockResolvedValue({ data: new Blob(['x']) })
    await onboardingService.downloadDatasetTemplate('subjects', 'csv')
    const [url, cfg] = mocked.get.mock.calls[0]
    expect(url).toContain('/onboarding/datasets/subjects/template/')
    expect(cfg).toMatchObject({ params: { file_format: 'csv' } })
  })

  it('uploads multipart with optional dataset', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'r1' } })
    await onboardingService.upload(new File(['a'], 's.csv'), 'holidays')
    const [url, body] = mocked.post.mock.calls[0]
    expect(url).toContain('/onboarding/runs/')
    expect((body as FormData).get('file')).toBeInstanceOf(File)
    expect((body as FormData).get('dataset')).toBe('holidays')
  })

  it('commitAll loops until done using next_offset and sends valid_only', async () => {
    mocked.post
      .mockResolvedValueOnce({ data: { done: false, next_offset: 50, total: 80 } })
      .mockResolvedValueOnce({ data: { done: true, next_offset: 80, total: 80 } })
    const progress = vi.fn()
    const out = await onboardingService.commitAll('r1', { validOnly: true, onProgress: progress })
    expect(out.cancelled).toBe(false)
    expect(progress).toHaveBeenCalledTimes(2)
    expect(mocked.post.mock.calls[0][1]).toMatchObject({ valid_only: 'true', limit: 50 })
    expect(mocked.post.mock.calls[1][1]).toMatchObject({ offset: 50 })
    expect(mocked.post.mock.calls[1][0]).toContain('/runs/r1/commit/')
  })

  it('commitAll stops between chunks and reports errors', async () => {
    mocked.post.mockResolvedValue({ data: { done: false, next_offset: 50, total: 80 } })
    const stopped = await onboardingService.commitAll('r1', { shouldStop: () => true })
    expect(stopped.cancelled).toBe(true)
    expect(mocked.post).toHaveBeenCalledTimes(1)
    mocked.post.mockRejectedValueOnce(new Error('net'))
    const failed = await onboardingService.commitAll('r1')
    expect(failed.error).toBeInstanceOf(Error)
  })

  it('cancels with DELETE and counts students', async () => {
    mocked.delete.mockResolvedValue({})
    await onboardingService.cancel('r1')
    expect(mocked.delete.mock.calls[0][0]).toContain('/runs/r1/')
    mocked.get.mockResolvedValue({ data: { count: 0, results: [] } })
    expect(await onboardingService.studentCount()).toBe(0)
  })
})

describe('mergeExtras', () => {
  it('concatenates chunk CSVs (header only in the first) and sums counts', async () => {
    const { mergeExtras } = await import('./onboardingApi')
    const acc = {}
    mergeExtras(acc, { staff_credentials: { filename: 's.csv', csv: 'user,pass\r\na,1\r\n', count: 1 } })
    mergeExtras(acc, { staff_credentials: { filename: 's.csv', csv: 'b,2\r\n', count: 1 }, students: { filename: 'st.csv', csv: 'h\r\nx\r\n', count: 1 } })
    expect(acc).toEqual({
      staff_credentials: { filename: 's.csv', csv: 'user,pass\r\na,1\r\nb,2\r\n', count: 2 },
      students: { filename: 'st.csv', csv: 'h\r\nx\r\n', count: 1 },
    })
    mergeExtras(acc, undefined)
    expect(Object.keys(acc)).toHaveLength(2)
  })
})
