import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { guardiansService, guardianErrorMessage, moveItem } from './guardiansApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)
const S = 's1'

describe('guardiansService', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tkn')
  })

  it('lists active guardians by default and sends include_ended when asked', async () => {
    mocked.get.mockResolvedValue({ data: { student: S, count: 0, results: [] } })
    await guardiansService.list(S)
    expect(mocked.get.mock.calls[0][0]).toContain(`/academics/students/${S}/guardians/`)
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ headers: { Authorization: 'Bearer tkn' } })
    expect((mocked.get.mock.calls[0][1] as { params?: unknown }).params).toBeUndefined()
    await guardiansService.list(S, true)
    expect(mocked.get.mock.calls[1][1]).toMatchObject({ params: { include_ended: 1 } })
  })

  it('patches flags on the guardian id', async () => {
    mocked.patch.mockResolvedValue({ data: {} })
    await guardiansService.updateFlags(S, 'g1', { can_pickup: true })
    expect(mocked.patch.mock.calls[0][0]).toContain(`/students/${S}/guardians/g1/`)
    expect(mocked.patch.mock.calls[0][1]).toEqual({ can_pickup: true })
  })

  it('reorders with one ordered list of guardian ids', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await guardiansService.reorder(S, ['b', 'a'])
    expect(mocked.post.mock.calls[0][0]).toContain('/guardians/reorder/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ guardian_ids: ['b', 'a'] })
  })

  it('ends (optionally dated) and restores a relationship', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await guardiansService.end(S, 'g1')
    expect(mocked.post.mock.calls[0][0]).toContain('/guardians/g1/end/')
    expect(mocked.post.mock.calls[0][1]).toEqual({})
    await guardiansService.end(S, 'g1', '2026-01-02')
    expect(mocked.post.mock.calls[1][1]).toEqual({ end_date: '2026-01-02' })
    await guardiansService.restore(S, 'g1')
    expect(mocked.post.mock.calls[2][0]).toContain('/guardians/g1/restore/')
  })

  it('sets and clears a restriction, sending null for an empty expiry', async () => {
    mocked.put.mockResolvedValue({ data: {} })
    mocked.delete.mockResolvedValue({ data: {} })
    await guardiansService.setRestriction(S, 'g1', 'No pickup', '')
    expect(mocked.put.mock.calls[0][0]).toContain('/guardians/g1/restriction/')
    expect(mocked.put.mock.calls[0][1]).toEqual({ note: 'No pickup', expires_on: null })
    await guardiansService.setRestriction(S, 'g1', 'No pickup', '2026-05-05')
    expect(mocked.put.mock.calls[1][1]).toEqual({ note: 'No pickup', expires_on: '2026-05-05' })
    await guardiansService.clearRestriction(S, 'g1')
    expect(mocked.delete.mock.calls[0][0]).toContain('/guardians/g1/restriction/')
  })

  it('loads the pickup summary', async () => {
    mocked.get.mockResolvedValue({ data: { count: 0, authorised: [] } })
    await guardiansService.pickupSummary(S)
    expect(mocked.get.mock.calls[0][0]).toContain(`/students/${S}/pickup-summary/`)
  })
})

describe('moveItem', () => {
  it('moves up and down and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
    const same = ['a', 'b']
    expect(moveItem(same, 0, -1)).toBe(same)
    expect(moveItem(same, 1, 1)).toBe(same)
  })
})

describe('guardianErrorMessage', () => {
  it('explains 403 and surfaces the first 400 message', () => {
    mocked.isAxiosError.mockReturnValue(true)
    expect(guardianErrorMessage({ response: { status: 403 } })).toMatch(/administrator/)
    expect(guardianErrorMessage({ response: { status: 400, data: { note: ['A restriction note is required.'] } } })).toBe(
      'A restriction note is required.'
    )
    mocked.isAxiosError.mockReturnValue(false)
    expect(guardianErrorMessage(new Error('x'))).toMatch(/try again/)
  })
})
