import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LeaveCalendar } from './LeaveCalendar'
import type { Holiday } from '../../../types/hr.types'

const originalTZ = process.env.TZ
beforeAll(() => {
  // Zone ahead of UTC: local midnight is the previous day in UTC, which broke date matching.
  process.env.TZ = 'Asia/Kolkata'
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00+05:30'))
})
afterAll(() => {
  vi.useRealTimers()
  if (originalTZ === undefined) {
    delete process.env.TZ
  } else {
    process.env.TZ = originalTZ
  }
})

describe('LeaveCalendar dates in an IST browser (S4-2)', () => {
  it('puts a holiday on its own day, not the day before', () => {
    expect(new Date(2026, 11, 8).toISOString().startsWith('2026-12-07')).toBe(true) // sanity: TZ is in effect
    const holiday = { id: 'h1', name: 'Winter Fest', date: '2026-12-08' } as Holiday
    render(<LeaveCalendar leaves={[]} holidays={[holiday]} leaveTypes={[]} />)
    const cell = screen.getByTitle('Winter Fest').closest('div[class*="min-h-"]')!
    expect(cell.firstElementChild?.textContent).toBe('8')
  })
})
