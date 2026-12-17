import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { AbsenteesReport } from './AbsenteesReport'
import { PeriodRoster } from './PeriodRoster'

vi.mock('../../services/api/attendanceModesApi', () => ({
  attendanceModesApi: {
    getSettings: vi.fn(), getAbsentees: vi.fn(), getPeriodRoster: vi.fn(), savePeriodAttendance: vi.fn(),
  },
}))
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getSections: vi.fn().mockResolvedValue({ results: [] }) } }))
vi.mock('../../services/api/timetableApi', () => ({ timetableService: { getPeriods: vi.fn().mockResolvedValue([]) } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const api = vi.mocked(attendanceModesApi)
const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('On approved leave chip on attendance screens', () => {
  beforeEach(() => vi.clearAllMocks())

  it('absentees list flags only students on approved leave', async () => {
    api.getSettings.mockResolvedValue({ mode: 'daily' } as never)
    api.getAbsentees.mockResolvedValue([
      { student_id: 's1', name: 'Aman', admission_number: 'A1', section: '5A', period: null, status: 'absent', remarks: '', on_leave: true },
      { student_id: 's2', name: 'Bela', admission_number: 'A2', section: '5A', period: null, status: 'absent', remarks: '' },
    ])
    wrap(<AbsenteesReport />)
    await screen.findByText('Bela')
    const chips = screen.getAllByTestId('on-leave-chip')
    expect(chips).toHaveLength(1)
    expect(chips[0].closest('td')?.textContent).toContain('Aman')
    // the mark itself is unchanged
    expect(screen.getAllByText('absent')).toHaveLength(2)
  })

  it('period roster flags the student next to their name', async () => {
    api.getPeriodRoster.mockResolvedValue([
      { student_id: 's1', name: 'Aman', roll_number: '1', status: null, on_leave: true },
      { student_id: 's2', name: 'Bela', roll_number: '2', status: null, on_leave: false },
    ])
    wrap(<PeriodRoster target={{ sectionId: 'sec', sectionName: '5A', periodId: 'p1', periodName: 'P1' }} date="2026-12-16" onBack={() => undefined} />)
    await screen.findByText(/Bela/)
    expect(screen.getAllByTestId('on-leave-chip')).toHaveLength(1)
  })
})
