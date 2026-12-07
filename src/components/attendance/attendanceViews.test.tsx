/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { adaptPrincipalToday } from '../../services/api/principalTodayApi'
import { DaySummaryCard } from './DaySummaryCard'
import { AbsenteesReport } from './AbsenteesReport'
import { ChronicAbsenceReport } from './ChronicAbsenceReport'

vi.mock('../../services/api/attendanceModesApi', () => ({
  attendanceModesApi: {
    getSettings: vi.fn(), getDaySummary: vi.fn(), getAbsentees: vi.fn(),
    downloadAbsenteesCsv: vi.fn(), getChronicAbsence: vi.fn(),
  },
}))
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getSections: vi.fn().mockResolvedValue({ results: [] }) } }))
vi.mock('../../services/api/timetableApi', () => ({ timetableService: { getPeriods: vi.fn().mockResolvedValue([]) } }))
vi.mock('../../lib/csv', async (orig) => ({ ...(await orig<typeof import('../../lib/csv')>()), downloadBlob: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { downloadBlob } from '../../lib/csv'

const api = vi.mocked(attendanceModesApi)
const settings = (mode: 'daily' | 'period') => ({
  mode, daily_present_threshold_percent: 75, allow_backdated_entry: false, max_backdated_days: 0,
  notify_parents_on_absent: true, low_attendance_threshold: 75, mode_changed_at: null,
})
const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('DaySummaryCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the derived day status with an expandable period breakdown in period mode', async () => {
    api.getDaySummary.mockResolvedValue({
      mode: 'period',
      results: [{ date: '2026-12-05', status: 'partial', present_periods: 3, total_periods: 4,
        periods: [{ period_id: 'p1', period_name: 'Period 1', status: 'present' }, { period_id: 'p2', period_name: 'Period 2', status: 'absent' }] }],
    })
    const user = userEvent.setup()
    wrap(<DaySummaryCard studentId="s1" />)
    expect(await screen.findByText('Partly present')).toBeTruthy()
    expect(screen.getByText('3/4 periods')).toBeTruthy()
    expect(screen.queryByText('Period 2')).toBeNull()
    await user.click(screen.getByRole('button', { name: /2026-12-05/ }))
    expect(screen.getByText('Period 2')).toBeTruthy()
  })

  it('renders nothing in daily mode', async () => {
    api.getDaySummary.mockResolvedValue({ mode: 'daily', results: [] })
    const { container } = wrap(<DaySummaryCard studentId="s1" />)
    await waitFor(() => expect(api.getDaySummary).toHaveBeenCalled())
    await waitFor(() => expect(container.textContent).toBe(''))
  })
})

describe('AbsenteesReport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows rows, hides the period filter in daily mode, and exports CSV', async () => {
    api.getSettings.mockResolvedValue(settings('daily'))
    api.getAbsentees.mockResolvedValue([{ student_id: 's1', name: 'Aman', admission_number: 'A1', section: '5A', period: null, status: 'absent', remarks: '' }])
    api.downloadAbsenteesCsv.mockResolvedValue(new Blob(['x']))
    const user = userEvent.setup()
    wrap(<AbsenteesReport />)
    expect(await screen.findByText('Aman')).toBeTruthy()
    await waitFor(() => expect(screen.queryByLabelText('Period')).toBeNull())
    await user.click(screen.getByRole('button', { name: /download csv/i }))
    await waitFor(() => expect(vi.mocked(downloadBlob)).toHaveBeenCalled())
  })

  it('shows the period filter in period mode', async () => {
    api.getSettings.mockResolvedValue(settings('period'))
    api.getAbsentees.mockResolvedValue([])
    wrap(<AbsenteesReport />)
    expect(await screen.findByLabelText('Period')).toBeTruthy()
    expect(await screen.findByText('No absentees for these filters.')).toBeTruthy()
  })

  it('shows an error state', async () => {
    api.getSettings.mockResolvedValue(settings('daily'))
    api.getAbsentees.mockRejectedValue(new Error('x'))
    wrap(<AbsenteesReport />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})

describe('ChronicAbsenceReport', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows percentage bars, the consecutive badge and exports client-side', async () => {
    api.getChronicAbsence.mockResolvedValue([
      { student: { id: 's1', name: 'Aman', admission_number: 'A1' }, section: '5A', percentage: 40, days_present: 8, days_absent: 12, days_recorded: 20, consecutive_absent_days: 4 },
    ])
    const user = userEvent.setup()
    wrap(<ChronicAbsenceReport />)
    expect(await screen.findByText('Aman')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40')
    expect(screen.getByText('4 days absent in a row')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /download csv/i }))
    expect(vi.mocked(downloadBlob)).toHaveBeenCalled()
  })

  it('sends threshold and min days when applied, and shows empty state', async () => {
    api.getChronicAbsence.mockResolvedValue([])
    const user = userEvent.setup()
    wrap(<ChronicAbsenceReport />)
    expect(await screen.findByText(/No students below 75%/)).toBeTruthy()
    const t = screen.getByLabelText(/attendance below/i)
    await user.clear(t)
    await user.type(t, '60')
    await user.click(screen.getByRole('button', { name: /apply/i }))
    await waitFor(() =>
      expect(api.getChronicAbsence.mock.calls.some((c) => c[0].threshold_percent === 60 && c[0].min_days === 5)).toBe(true),
    )
  })

  it('shows an error state', async () => {
    api.getChronicAbsence.mockRejectedValue(new Error('x'))
    wrap(<ChronicAbsenceReport />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})

describe('principal today missing periods', () => {
  it('is optional and normalised', () => {
    const d = adaptPrincipalToday({
      attendance: { students: { sections_not_marked: [
        { section_id: 'a', section: '5A', missing_periods: ['P1', { period_name: 'P3' }] },
        { section_id: 'b', section: '5B' },
      ] } },
    })
    expect(d.attendance.students.sections_not_marked[0].missing_periods).toEqual(['P1', 'P3'])
    expect(d.attendance.students.sections_not_marked[1].missing_periods).toEqual([])
  })
})
