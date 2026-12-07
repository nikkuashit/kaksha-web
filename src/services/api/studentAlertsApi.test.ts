import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { studentAlertsService, SEVERITY_STYLES } from './studentAlertsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('studentAlertsService', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tkn')
  })

  it('loads the combined alert list with the bearer header', async () => {
    mocked.get.mockResolvedValue({ data: { student: 's1', count: 0, results: [] } })
    const out = await studentAlertsService.list('s1')
    expect(out.count).toBe(0)
    expect(mocked.get.mock.calls[0][0]).toContain('/academics/students/s1/alerts/')
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ headers: { Authorization: 'Bearer tkn' } })
  })

  it('creates, updates and deletes custom alerts', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'a1' } })
    mocked.patch.mockResolvedValue({ data: { id: 'a1' } })
    mocked.delete.mockResolvedValue({ data: null })
    await studentAlertsService.createCustom('s1', { title: 'Gifted' })
    expect(mocked.post.mock.calls[0][0]).toContain('/students/s1/custom-alerts/')
    await studentAlertsService.updateCustom('s1', 'a1', { severity: 'warning' })
    expect(mocked.patch.mock.calls[0][0]).toContain('/custom-alerts/a1/')
    await studentAlertsService.deleteCustom('s1', 'a1')
    expect(mocked.delete.mock.calls[0][0]).toContain('/custom-alerts/a1/')
  })

  it('lists only deleted students and restores one', async () => {
    mocked.get.mockResolvedValue({ data: { results: [{ id: 'x' }] } })
    mocked.post.mockResolvedValue({ data: { id: 'x' } })
    expect(await studentAlertsService.listDeletedStudents()).toEqual([{ id: 'x' }])
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { only_deleted: 1 } })
    await studentAlertsService.restoreStudent('x')
    expect(mocked.post.mock.calls[0][0]).toContain('/academics/students/x/restore/')
  })

  it('has a colour per severity', () => {
    expect(Object.keys(SEVERITY_STYLES).sort()).toEqual(['critical', 'info', 'warning'])
  })
})
