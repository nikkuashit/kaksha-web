import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './leave-calendar'

const { calendar } = vi.hoisted(() => ({ calendar: vi.fn() }))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('../../services/api/hrApi', () => ({
  leaveRequestApi: { calendar },
  leaveTypeApi: { getAll: vi.fn().mockResolvedValue([]) },
  departmentApi: { getAll: vi.fn().mockResolvedValue([]) },
  employeeApi: { getAll: vi.fn().mockResolvedValue([]) },
}))

const originalTZ = process.env.TZ
beforeAll(() => {
  process.env.TZ = 'Asia/Kolkata'
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00+05:30'))
  calendar.mockResolvedValue([])
})
afterAll(() => {
  vi.useRealTimers()
  if (originalTZ === undefined) {
    delete process.env.TZ
  } else {
    process.env.TZ = originalTZ
  }
})

describe('admin leave calendar range (S4-2)', () => {
  it('requests the visible grid with local dates (no UTC shift to the previous day in IST)', async () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    await waitFor(() => expect(calendar).toHaveBeenCalled())
    // December 2026 grid: Sunday 29 Nov .. Saturday 2 Jan
    expect(calendar.mock.calls[0][0]).toMatchObject({ start_date: '2026-11-29', end_date: '2027-01-02' })
  })
})
