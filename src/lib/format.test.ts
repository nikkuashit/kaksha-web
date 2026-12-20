import { describe, it, expect, afterEach } from 'vitest'
import { formatINR, formatMoney, formatDate, formatDateTime, formatNumber } from './format'
import { DEFAULT_LOCALE, isSchoolWeekend, schoolTodayIso, setLocale } from './locale'

afterEach(() => { setLocale(DEFAULT_LOCALE) })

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
  it('stays in rupees with Indian grouping even for a school in another country', () => {
    setLocale({ country_code: 'AE', currency: 'AED' })
    expect(formatINR(1234567)).toBe('₹12,34,567')
  })
})

describe('formatMoney follows the school', () => {
  it('uses rupees by default', () => {
    expect(formatMoney(1234567)).toBe('₹12,34,567')
  })
  it.each([
    ['AE', 'AED', 1500, /AED/],
    ['NG', 'NGN', 1500, /NGN|₦/],
    ['KE', 'KES', 1500, /KES|Ksh/],
    ['BR', 'BRL', 1500, /R\$|BRL/],
    ['CO', 'COP', 1500, /COP|\$/],
    ['US', 'USD', 1500, /\$/],
  ])('%s shows %s', (country, currency, amount, pattern) => {
    setLocale({ country_code: country, currency })
    const out = formatMoney(amount)
    expect(out).toMatch(pattern)
    expect(out).toContain('1,500')
    expect(out).not.toContain('₹')
  })
  it('shows two decimals on request and zero for junk', () => {
    setLocale({ country_code: 'AE', currency: 'AED' })
    expect(formatMoney(10, { decimals: true })).toMatch(/10\.00/)
    expect(formatMoney('x')).toMatch(/0/)
  })
})

describe('dates and numbers', () => {
  it('formatDate handles invalid input', () => {
    expect(formatDate(null)).toBe('-')
    expect(formatDate('nope')).toBe('-')
  })
  it('formats the same day for an Indian school', () => {
    expect(formatDate('2026-11-30T12:00:00Z')).toBe('30 Nov 2026')
  })
  it('formatDateTime uses the school time zone', () => {
    const noonUtc = '2026-11-30T12:00:00Z'
    setLocale({ timezone: 'Asia/Kolkata' })
    expect(formatDateTime(noonUtc)).toMatch(/5:30/)
    setLocale({ timezone: 'Asia/Dubai', country_code: 'AE' })
    expect(formatDateTime(noonUtc)).toMatch(/4:00/)
  })
  it('formatNumber groups for the school country', () => {
    expect(formatNumber(1234567)).toBe('12,34,567')
    setLocale({ country_code: 'US' })
    expect(formatNumber(1234567)).toBe('1,234,567')
  })
})

describe('school today and weekend', () => {
  it('"today" is the day in the school zone, not the UTC day', () => {
    const lateUtc = new Date('2026-11-29T20:00:00Z') // 01:30 on the 30th in India
    setLocale({ timezone: 'Asia/Kolkata' })
    expect(schoolTodayIso(lateUtc)).toBe('2026-11-30')
    setLocale({ timezone: 'America/Bogota' })
    expect(schoolTodayIso(lateUtc)).toBe('2026-11-29')
  })
  it('weekend follows the school setting', () => {
    const saturday = new Date('2026-11-28T10:00:00')
    const sunday = new Date('2026-11-29T10:00:00')
    expect(isSchoolWeekend(sunday)).toBe(true)
    expect(isSchoolWeekend(saturday)).toBe(false)
    setLocale({ weekend_days: [5, 6] })
    expect(isSchoolWeekend(saturday)).toBe(true)
  })
})
