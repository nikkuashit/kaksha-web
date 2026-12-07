/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { Route } from './attendance'

vi.mock('../../services/api/attendanceModesApi', () => ({
  attendanceModesApi: { getSettings: vi.fn(), getMyPeriods: vi.fn() },
}))
vi.mock('../../components/layouts/StaffLayout', () => ({
  StaffLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('../../hooks/useAttendance', () => ({
  useAttendanceSessions: () => ({ sessions: [], loading: false }),
  useClassAttendance: () => ({
    students: [], loading: false, error: null, updateStudentStatus: vi.fn(), markAllPresent: vi.fn(),
    save: vi.fn(), saving: false, isDirty: false, refresh: vi.fn(),
  }),
}))
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getSections: vi.fn().mockResolvedValue({ results: [] }) } }))

const api = vi.mocked(attendanceModesApi)
const base: any = {
  daily_present_threshold_percent: 75, allow_backdated_entry: false, max_backdated_days: 0,
  notify_parents_on_absent: true, low_attendance_threshold: 75, mode_changed_at: null,
}

function renderPage() {
  const Page = Route.options.component as React.ComponentType
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><Page /></QueryClientProvider>)
}

describe('staff attendance reacts to the school mode', () => {
  beforeEach(() => vi.resetAllMocks())

  it('daily mode keeps the existing screen and never asks for periods', async () => {
    api.getSettings.mockResolvedValue({ ...base, mode: 'daily' })
    renderPage()
    expect(await screen.findByText(/Tap photos to mark/)).toBeTruthy()
    expect(screen.queryByText('My periods today')).toBeNull()
    expect(api.getMyPeriods).not.toHaveBeenCalled()
  })

  it('period mode shows my periods today', async () => {
    api.getSettings.mockResolvedValue({ ...base, mode: 'period' })
    api.getMyPeriods.mockResolvedValue({ mode: 'period', date: 'd', items: [] })
    renderPage()
    expect(await screen.findByText('My periods today')).toBeTruthy()
    expect(screen.queryByText(/Tap photos to mark/)).toBeNull()
  })

  it('falls back to the daily screen when settings cannot be loaded', async () => {
    api.getSettings.mockRejectedValue(new Error('x'))
    renderPage()
    expect(await screen.findByText(/Tap photos to mark/)).toBeTruthy()
  })
})
