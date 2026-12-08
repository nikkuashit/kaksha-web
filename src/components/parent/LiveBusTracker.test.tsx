import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { LiveBusTracker, type BusRoute } from './LiveBusTracker'

const route: BusRoute = {
  id: 'r', busNumber: 'B1', driverName: 'D', driverPhone: '1', status: 'in_transit', currentStopIndex: 0,
  routeType: 'pickup', lastUpdated: '2026-12-08T08:00:00Z',
  stops: [{ id: 's1', name: 'Stop A', sequence: 1, estimatedTime: '08:10', status: 'pending' }],
  children: [{ id: 'c1', name: 'Aarav', className: '5A', stopName: 'Stop A', boardingStatus: 'not_boarded' }],
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('LiveBusTracker auto-refresh (S3-15b)', () => {
  it('calls the latest onRefresh, not the one from the first render', async () => {
    const first = vi.fn().mockResolvedValue(undefined)
    const second = vi.fn().mockResolvedValue(undefined)
    const { rerender } = render(<LiveBusTracker route={route} onRefresh={first} />)
    rerender(<LiveBusTracker route={route} onRefresh={second} />)
    await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })
})
