import { describe, it, expect } from 'vitest'
import { maskPhone, telHref } from './hubMasking'

describe('maskPhone', () => {
  it('keeps only the last four digits', () => {
    expect(maskPhone('+919876543210')).toBe('******3210')
    expect(maskPhone('+91 98765 43210')).toBe('******3210')
    expect(maskPhone('098765-43210')).toBe('******3210')
  })
  it('keeps an already masked value and never leaks a longer tail', () => {
    expect(maskPhone('******3210')).toBe('******3210')
    expect(maskPhone('98765**210')).toBe('******5210')
  })
  it('handles empty and non-numeric input', () => {
    expect(maskPhone('')).toBe('')
    expect(maskPhone(null)).toBe('')
    expect(maskPhone(undefined)).toBe('')
    expect(maskPhone('n/a')).toBe('******')
  })
  it('never contains more than four digits', () => {
    for (const v of ['+919876543210', '9876543210', '123456789012345', '12']) {
      expect((maskPhone(v).match(/\d/g) ?? []).length).toBeLessThanOrEqual(4)
    }
  })
})

describe('telHref', () => {
  it('keeps only dialable characters', () => {
    expect(telHref('+91 98765-43210')).toBe('tel:+919876543210')
    expect(telHref('javascript:alert(1)')).toBe('tel:1')
  })
})
