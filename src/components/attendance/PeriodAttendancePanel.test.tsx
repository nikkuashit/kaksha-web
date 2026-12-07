/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { PeriodAttendancePanel } from './PeriodAttendancePanel'

vi.mock('../../services/api/attendanceModesApi', () => ({
  attendanceModesApi: {
    getSettings: vi.fn(), getMyPeriods: vi.fn(), getPeriodRoster: vi.fn(), savePeriodAttendance: vi.fn(),
  },
}))
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getSections: vi.fn().mockResolvedValue({ results: [] }) } }))
vi.mock('../../services/api/timetableApi', () => ({ timetableService: { getPeriods: vi.fn().mockResolvedValue([]) } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const api = vi.mocked(attendanceModesApi)
const settings = {
  mode: 'period' as const, daily_present_threshold_percent: 75, allow_backdated_entry: true,
  max_backdated_days: 3, notify_parents_on_absent: true, low_attendance_threshold: 75, mode_changed_at: null,
}
const item = (over = {}) => ({
  entry_id: 'e1', period_id: 'p1', period_name: 'Period 1', start_time: '08:00:00', end_time: '08:45:00',
  section_id: 'sec1', section_name: 'Class 5A', subject: 'Maths', is_substitution: false, marked: 0, is_marked: false,
  present_count: 0, absent_count: 0, total_students: 2, ...over,
})

function renderPanel(isAdmin = false) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><PeriodAttendancePanel isAdmin={isAdmin} /></QueryClientProvider>)
}

describe('PeriodAttendancePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getSettings.mockResolvedValue(settings)
  })

  it('lists my periods with time, section, subject and marked state', async () => {
    api.getMyPeriods.mockResolvedValue({
      mode: 'period', date: 'd',
      items: [
        item(),
        item({ entry_id: 'e2', period_id: 'p2', period_name: 'Period 2', marked: 30, is_marked: true, present_count: 28, total_students: 30, is_substitution: true }),
        item({ entry_id: 'e3', period_id: 'p3', period_name: 'Period 3', marked: 12, is_marked: false, present_count: 11, total_students: 30 }),
      ],
    })
    renderPanel()
    expect(await screen.findByText('Period 1')).toBeTruthy()
    expect(screen.getAllByText('08:00-08:45')).toHaveLength(3)
    expect(screen.getAllByText('Class 5A · Maths')).toHaveLength(3)
    expect(screen.getByText('Not marked')).toBeTruthy()
    expect(screen.getByText('Marked 30/30')).toBeTruthy()
    expect(screen.getByText('Partly marked 12/30')).toBeTruthy()
    expect(screen.getByText('Substitution')).toBeTruthy()
    expect(screen.getByText('My periods today')).toBeTruthy()
  })

  it('shows the empty state', async () => {
    api.getMyPeriods.mockResolvedValue({ mode: 'period', date: 'd', items: [] })
    renderPanel()
    expect(await screen.findByText('No periods today')).toBeTruthy()
  })

  it('shows an error with retry', async () => {
    api.getMyPeriods.mockRejectedValue(new Error('x'))
    renderPanel()
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy()
  })

  it('opens the roster, marks, and saves through bulk-create with the period', async () => {
    api.getMyPeriods.mockResolvedValue({ mode: 'period', date: 'd', items: [item()] })
    api.getPeriodRoster.mockResolvedValue([
      { student_id: 's1', name: 'Aman', roll_number: '1', status: null },
      { student_id: 's2', name: 'Bela', roll_number: '2', status: null },
    ])
    api.savePeriodAttendance.mockResolvedValue({})
    const user = userEvent.setup()
    renderPanel()
    await user.click(await screen.findByText('Period 1'))
    expect(await screen.findByText('Aman')).toBeTruthy()
    expect(api.getPeriodRoster.mock.calls[0][0]).toMatchObject({ section: 'sec1', period: 'p1' })
    await user.click(screen.getByRole('button', { name: /mark all present/i }))
    await user.click(screen.getAllByRole('button', { name: 'Absent' })[0])
    await user.click(screen.getByRole('button', { name: /^save$/i }))
    await waitFor(() => expect(api.savePeriodAttendance).toHaveBeenCalled())
    const body = api.savePeriodAttendance.mock.calls[0][0]
    expect(body.period).toBe('p1')
    expect(body.section_id).toBe('sec1')
    expect(body.attendance_records).toEqual([
      { student_id: 's1', status: 'absent' },
      { student_id: 's2', status: 'present' },
    ])
  })

  it('limits the date picker by the backdating settings', async () => {
    api.getMyPeriods.mockResolvedValue({ mode: 'period', date: 'd', items: [] })
    api.getSettings.mockResolvedValue({ ...settings, allow_backdated_entry: false })
    renderPanel()
    await screen.findByText('No periods today')
    const input = screen.getByLabelText('Date')
    expect(input.getAttribute('min')).toBe(input.getAttribute('max'))
  })

  it('lets an admin pick any section and period', async () => {
    api.getMyPeriods.mockResolvedValue({ mode: 'period', date: 'd', items: [] })
    renderPanel(true)
    expect(await screen.findByText('Any section and period')).toBeTruthy()
  })
})
