import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { studentPortalApi, portalErrorMessage } from './studentPortalApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('studentPortalApi', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tok')
  })

  it('reads each portal endpoint with the auth header', async () => {
    mocked.get.mockResolvedValue({ data: { ok: 1 } })
    await studentPortalApi.getHome()
    await studentPortalApi.getGrades({ page: 2 })
    await studentPortalApi.getAssignments({ status: 'pending' })
    await studentPortalApi.getAchievements()
    const urls = mocked.get.mock.calls.map((c) => c[0] as string)
    expect(urls[0]).toMatch(/\/academics\/student-portal\/home\/$/)
    expect(urls[1]).toMatch(/\/academics\/student-portal\/grades\/$/)
    expect(urls[2]).toMatch(/\/academics\/student-portal\/assignments\/$/)
    expect(urls[3]).toMatch(/\/academics\/student-portal\/achievements\/$/)
    expect((mocked.get.mock.calls[1][1] as { params: unknown }).params).toEqual({ page: 2 })
    expect((mocked.get.mock.calls[2][1] as { params: unknown }).params).toEqual({ status: 'pending' })
    expect((mocked.get.mock.calls[0][1] as { headers: unknown }).headers).toEqual({ Authorization: 'Bearer tok' })
  })

  it('submits text and file as multipart to the assignment submit endpoint', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'h1' } })
    const file = new File(['x'], 'work.pdf', { type: 'application/pdf' })
    await studentPortalApi.submitAssignment('h1', { text: 'my answer', file })
    expect(mocked.post.mock.calls[0][0]).toMatch(/\/academics\/student-portal\/assignments\/h1\/submit\/$/)
    const form = mocked.post.mock.calls[0][1] as FormData
    expect(form.get('submission_text')).toBe('my answer')
    expect((form.get('file') as File).name).toBe('work.pdf')
  })

  it('never talks to staff endpoints', async () => {
    mocked.get.mockResolvedValue({ data: {} })
    await studentPortalApi.getAssignments()
    expect(mocked.get.mock.calls[0][0]).not.toMatch(/\/homework\/|\/students\//)
  })

  it('turns API errors into short messages', () => {
    expect(portalErrorMessage({ response: { data: { detail: 'You have already submitted this assignment.' } } })).toMatch(/already submitted/)
    expect(portalErrorMessage({ response: { data: { file: ['too big'] } } })).toBe('too big')
    expect(portalErrorMessage(new Error('boom'))).toMatch(/Something went wrong/)
  })
})
