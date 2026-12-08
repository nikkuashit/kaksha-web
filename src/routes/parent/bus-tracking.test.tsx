import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './bus-tracking'

const { get, success } = vi.hoisted(() => ({ get: vi.fn(), success: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success, error: vi.fn() } }))
vi.mock('axios', () => ({ default: { get } }))
vi.mock('@/hooks/useParentDashboard', () => ({ useMyChildren: () => ({ data: { children: [{ id: 'kid-1' }] } }) }))
vi.mock('@/hooks/useSelectedChild', () => ({ useSelectedChild: () => ({ studentId: 'kid-1', select: vi.fn() }) }))
vi.mock('@/components/parent/ChildSelect', () => ({ ChildSelect: () => null }))
vi.mock('@/components/layouts/ParentLayout', () => ({ ParentLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('@/components/parent', () => ({
  BusRouteProgress: () => null,
  BMADBusStatusCard: () => null,
  LiveBusTrackerMap: () => null,
}))

const inProgress = (eta: number | null) => ({
  data: {
    status: 'in_progress',
    trip: { id: 't', route_name: 'R', vehicle_number: 'V', driver_name: 'D', driver_phone: '1', start_time: '' },
    current_location: { latitude: 1, longitude: 1, last_update: null },
    student_stop: { name: 'Stop', latitude: 1, longitude: 1, eta_minutes: eta },
    route_stops: [],
  },
})

beforeEach(() => {
  vi.useFakeTimers()
  success.mockClear()
  get.mockReset()
})
afterEach(() => vi.useRealTimers())

describe('parent bus tracking notifications (S3-15a)', () => {
  it('toasts "2 minutes away" once, not on every 30s poll', async () => {
    get.mockResolvedValue(inProgress(1))
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    for (let i = 0; i < 3; i++) {
      await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
    }
    expect(get.mock.calls.length).toBeGreaterThanOrEqual(4)
    expect(success).toHaveBeenCalledTimes(1)
  })

  it('notifies again after the bus has moved away and come back', async () => {
    get
      .mockResolvedValueOnce(inProgress(1))
      .mockResolvedValueOnce(inProgress(10))
      .mockResolvedValue(inProgress(1))
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
    await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
    expect(success).toHaveBeenCalledTimes(2)
  })
})
