import { describe, it, expect } from 'vitest'
import { formatINR, formatDate } from './format'

describe('formatINR', () => {
  it('groups in lakhs/crores', () => {
    expect(formatINR(1234567)).toBe('₹12,34,567')
    expect(formatINR(999)).toBe('₹999')
  })
  it('handles strings, null, NaN', () => {
    expect(formatINR('1500.50')).toBe('₹1,500.5')
    expect(formatINR(null)).toBe('₹0')
    expect(formatINR(undefined)).toBe('₹0')
    expect(formatINR(NaN)).toBe('₹0')
    expect(formatINR('abc')).toBe('₹0')
  })
  it('supports fixed decimals and negatives', () => {
    expect(formatINR(1500, { decimals: true })).toBe('₹1,500.00')
    expect(formatINR(-2500)).toBe('-₹2,500')
  })
})

describe('formatDate', () => {
  it('handles invalid', () => {
    expect(formatDate(null)).toBe('-')
    expect(formatDate('nope')).toBe('-')
  })
})
