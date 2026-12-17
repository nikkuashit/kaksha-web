import { describe, it, expect } from 'vitest'
import { addDaysIso, formatDay, formatLeaveRange, todayIso } from './leaveFormat'

describe('leaveFormat', () => {
  it('formats single day, same-month and cross-month ranges', () => {
    expect(formatLeaveRange('2026-12-12', '2026-12-12')).toBe('12 Dec')
    expect(formatLeaveRange('2026-12-12', '2026-12-14')).toBe('12-14 Dec')
    expect(formatLeaveRange('2026-12-28', '2027-01-02')).toBe('28 Dec - 2 Jan')
  })
  it('is not shifted by the time zone and survives bad input', () => {
    expect(formatDay('2026-01-01')).toContain('2026')
    expect(formatDay('')).toBe('')
    expect(formatLeaveRange('x', 'y')).toBe('x - y')
  })
  it('does date maths on calendar days', () => {
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28')
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
