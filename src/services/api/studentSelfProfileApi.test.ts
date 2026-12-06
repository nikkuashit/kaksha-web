import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { academicsService } from './academicsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('a student reads and edits their own profile', () => {
  beforeEach(() => vi.resetAllMocks())

  it('reads from the own-profile endpoint, never the staff student endpoint', async () => {
    mocked.get.mockResolvedValue({ data: { id: 's1', guardians: [] } })
    const p = await academicsService.getMyStudentProfile()
    expect(mocked.get.mock.calls[0][0]).toContain('/academics/students/me/')
    expect(mocked.get.mock.calls[0][0]).not.toMatch(/students\/[0-9a-f-]{8,}\//)
    expect(p.id).toBe('s1')
  })

  it('sends only the fields a student may change', async () => {
    mocked.patch.mockResolvedValue({ data: { id: 's1', phone: '9999999999' } })
    await academicsService.updateMyStudentProfile({ phone: '9999999999', address_line1: '12 Road' })
    expect(mocked.patch.mock.calls[0][0]).toContain('/academics/students/me/')
    expect(mocked.patch.mock.calls[0][1]).toEqual({ phone: '9999999999', address_line1: '12 Road' })
  })
})
