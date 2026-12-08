import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { complianceApi, FeeDuesError } from './complianceApi'

vi.mock('axios', async () => {
  const actual = await vi.importActual<typeof import('axios')>('axios')
  return {
    default: {
      ...actual.default,
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      isAxiosError: actual.default.isAxiosError,
    },
  }
})
const mocked = vi.mocked(axios, true)

describe('complianceApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('reads and patches the report card board and language', async () => {
    mocked.get.mockResolvedValue({ data: { report_card_board: 'cbse', report_card_language: 'en_hi' } })
    mocked.patch.mockResolvedValue({ data: { report_card_board: 'icse', report_card_language: 'en' } })
    expect((await complianceApi.getFormatSettings()).report_card_board).toBe('cbse')
    expect(String(mocked.get.mock.calls[0][0])).toContain('/academics/school-settings/')
    const saved = await complianceApi.updateFormatSettings({ report_card_board: 'icse' })
    expect(String(mocked.patch.mock.calls[0][0])).toContain('/academics/school-settings/current/')
    expect(mocked.patch.mock.calls[0][1]).toEqual({ report_card_board: 'icse' })
    expect(saved.report_card_board).toBe('icse')
  })

  it('defaults to generic/en when the API omits the fields', async () => {
    mocked.get.mockResolvedValue({ data: {} })
    expect(await complianceApi.getFormatSettings()).toEqual({ report_card_board: 'generic', report_card_language: 'en' })
  })

  it('validates UDISE data and drops blank params', async () => {
    mocked.get.mockResolvedValue({ data: { total: 1, complete: 0, incomplete: 1, issues: [], notice: 'n' } })
    const res = await complianceApi.validateUdise({ section: '', grade: 'g1' })
    expect(String(mocked.get.mock.calls[0][0])).toContain('/compliance/udise/validate/')
    expect((mocked.get.mock.calls[0][1] as { params: object }).params).toEqual({ grade: 'g1' })
    expect(res.incomplete).toBe(1)
  })

  it('turns a 409 fee_dues response into FeeDuesError', async () => {
    const err = Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { status: 409, data: { code: 'fee_dues', dues: '500.00' } },
    })
    mocked.post.mockRejectedValue(err)
    await expect(complianceApi.issue({ cert_type: 'tc', student: 's1' })).rejects.toBeInstanceOf(FeeDuesError)
    mocked.post.mockResolvedValue({ data: { number: 'TC-2026-27-0001' } })
    const cert = await complianceApi.issue({ cert_type: 'tc', student: 's1', acknowledge_dues: true })
    expect(cert.number).toBe('TC-2026-27-0001')
    expect(mocked.post.mock.calls[1][1]).toMatchObject({ acknowledge_dues: true })
  })

  it('cancels with a reason and sets the prefix', async () => {
    mocked.post.mockResolvedValue({ data: { status: 'cancelled' } })
    mocked.put.mockResolvedValue({ data: {} })
    await complianceApi.cancel('c1', 'wrong DOB')
    expect(String(mocked.post.mock.calls[0][0])).toContain('/compliance/certificates/c1/cancel/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ reason: 'wrong DOB' })
    await complianceApi.setPrefix('tc', 'TFR')
    expect(mocked.put.mock.calls[0][1]).toEqual({ cert_type: 'tc', prefix: 'TFR' })
  })

  it('accepts both paginated and plain register responses', async () => {
    mocked.get.mockResolvedValueOnce({ data: { results: [{ id: 'a' }] } })
    mocked.get.mockResolvedValueOnce({ data: [{ id: 'b' }] })
    expect((await complianceApi.listRegister({ cert_type: 'tc' }))[0].id).toBe('a')
    expect((await complianceApi.listRegister())[0].id).toBe('b')
  })
})
