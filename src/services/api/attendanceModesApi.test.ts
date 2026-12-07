import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { attendanceModesApi } from './attendanceModesApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('attendanceModesApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('reads and patches the current settings', async () => {
    mocked.get.mockResolvedValue({ data: { mode: 'daily' } })
    mocked.patch.mockResolvedValue({ data: { mode: 'period', warning: 'Careful' } })
    expect((await attendanceModesApi.getSettings()).mode).toBe('daily')
    expect(mocked.get.mock.calls[0][0]).toContain('/academics/attendance-settings/current/')
    const res = await attendanceModesApi.updateSettings({ mode: 'period' })
    expect(mocked.patch.mock.calls[0][0]).toContain('/academics/attendance-settings/current/')
    expect(mocked.patch.mock.calls[0][1]).toEqual({ mode: 'period' })
    expect(res.warning).toBe('Careful')
  })

  it('sends period on bulk-create only when given', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    const records = [{ student_id: 's1', status: 'present' as const }]
    await attendanceModesApi.savePeriodAttendance({ section_id: 'a', date: '2026-12-07', period: 'p1', attendance_records: records })
    await attendanceModesApi.savePeriodAttendance({ section_id: 'a', date: '2026-12-07', attendance_records: records })
    expect(mocked.post.mock.calls[0][0]).toContain('/academics/attendance/bulk-create/')
    expect(mocked.post.mock.calls[0][1]).toMatchObject({ period: 'p1' })
    expect('period' in (mocked.post.mock.calls[1][1] as object)).toBe(false)
  })

  it('calls my-periods, roster, day-summary, absentees and chronic-absence with the contract params', async () => {
    mocked.get.mockResolvedValue({ data: { items: [], results: [{ student_id: 's1', name: 'A', roll_number: '1', status: null }] } })
    await attendanceModesApi.getMyPeriods('2026-12-07')
    expect(mocked.get.mock.calls[0][1]?.params).toEqual({ date: '2026-12-07' })
    const roster = await attendanceModesApi.getPeriodRoster({ section: 'a', date: '2026-12-07', period: 'p1' })
    expect(mocked.get.mock.calls[1][0]).toContain('/attendance/period-roster/')
    expect(roster).toHaveLength(1)
    await attendanceModesApi.getDaySummary({ student: 's1', from: '2026-12-01', to: '2026-12-07' })
    expect(mocked.get.mock.calls[2][0]).toContain('/attendance/day-summary/')
    await attendanceModesApi.getAbsentees({ date: '2026-12-07', section: '', period: undefined, status: 'absent' })
    expect(mocked.get.mock.calls[3][1]?.params).toEqual({ date: '2026-12-07', status: 'absent' })
    await attendanceModesApi.downloadAbsenteesCsv({ date: '2026-12-07' })
    expect(mocked.get.mock.calls[4][1]?.params).toEqual({ date: '2026-12-07', format: 'csv' })
    await attendanceModesApi.getChronicAbsence({ threshold_percent: 75, min_days: 5 })
    expect(mocked.get.mock.calls[5][0]).toContain('/attendance/chronic-absence/')
    expect(mocked.get.mock.calls[5][1]?.params).toEqual({ threshold_percent: 75, min_days: 5 })
  })
})
