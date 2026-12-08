import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './attendance'

const bulkCreate = vi.fn().mockResolvedValue({ message: 'ok', created: 1, updated: 0 })
let capturedOnSave: ((r: unknown[]) => Promise<void>) | undefined

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('../../components/admin/attendance', () => ({
  AttendanceSheet: (p: { onSave: (r: unknown[]) => Promise<void> }) => {
    capturedOnSave = p.onSave
    return <div data-testid="sheet" />
  },
}))
vi.mock('../../components/attendance/PeriodAttendancePanel', () => ({ PeriodAttendancePanel: () => null }))
vi.mock('../../hooks/useAttendanceSettings', () => ({ useAttendanceMode: () => ({ mode: 'daily' }) }))
vi.mock('../../hooks/useAttendance', () => ({
  useAttendanceSessions: () => ({ sessions: [], loading: false }),
  useAttendanceSettings: () => ({ settings: null, loading: false, updateSettings: vi.fn() }),
  useClassAttendance: () => ({ students: [], loading: false, error: null, refresh: vi.fn(), save: vi.fn(), saving: false }),
  useAttendanceAnalytics: () => ({
    daily: null, weekly: null, monthly: null, lowAttendance: [], loading: false,
    fetchDaily: vi.fn(), fetchWeekly: vi.fn(), fetchMonthly: vi.fn(), fetchLowAttendance: vi.fn(),
  }),
}))
vi.mock('../../services/api/attendanceApi', () => ({
  attendanceService: { bulkCreate: (...a: unknown[]) => bulkCreate(...a), markAllPresent: vi.fn() },
}))
vi.mock('../../services/api/academicsApi', () => ({
  academicsService: {
    getAcademicYears: vi.fn().mockResolvedValue({ results: [{ id: 'y1', is_current: true }] }),
    getCurrentAcademicYear: vi.fn().mockResolvedValue({ id: 'y1', is_current: true }),
    getSections: vi.fn().mockResolvedValue({ results: [{ id: 'sec-1', full_name: '5-A' }] }),
  },
}))

describe('admin attendance page', () => {
  beforeEach(() => {
    bulkCreate.mockClear()
    capturedOnSave = undefined
    ;(Route as unknown as { useSearch: () => unknown }).useSearch = () => ({ tab: 'daily', class: 'sec-1', date: '2026-12-08' })
  })

  it('sends section_id (not class_id) to bulk-create', async () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    await waitFor(() => expect(screen.getByTestId('sheet')).toBeTruthy())
    await act(async () => {
      await capturedOnSave!([{ student_id: 's1', status: 'present' }])
    })
    expect(bulkCreate).toHaveBeenCalledTimes(1)
    const payload = bulkCreate.mock.calls[0][0] as Record<string, unknown>
    expect(payload.section_id).toBe('sec-1')
    expect('class_id' in payload).toBe(false)
  })
})
