import { beforeEach, describe, expect, it, vi } from 'vitest'
import { auditService, exportErrorMessage } from './auditApi'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('axios', () => ({ default: { get } }))

describe('auditService', () => {
  beforeEach(() => vi.resetAllMocks())

  it('lists with only the filled filters', async () => {
    get.mockResolvedValue({ data: { count: 0, results: [] } })
    await auditService.list({ action: 'update', search: '', page: 2 })
    expect(get).toHaveBeenCalledWith(expect.stringContaining('/tenants/audit-log/'), {
      params: { action: 'update', page: 2 },
    })
  })

  it('exports csv without paging params', async () => {
    get.mockResolvedValue({ data: new Blob(['x']) })
    await auditService.exportCsv({ action: 'login', page: 3, page_size: 25 })
    const [, cfg] = get.mock.calls[0]
    expect(cfg).toMatchObject({ params: { action: 'login', format: 'csv' }, responseType: 'blob' })
  })

  it('loads login history', async () => {
    get.mockResolvedValue({ data: [] })
    await auditService.loginHistory(7)
    expect(get).toHaveBeenCalledWith(expect.stringContaining('/accounts/users/7/login-history/'))
  })

  it('reads the too-many-rows message from a blob error', async () => {
    const blob = new Blob([JSON.stringify({ detail: 'Too many rows' })])
    expect(await exportErrorMessage({ response: { data: blob } })).toBe('Too many rows')
    expect(await exportErrorMessage(new Error('x'))).toContain('Could not export')
  })
})
