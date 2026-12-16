import { describe, it, expect } from 'vitest'
import {
  validateNumber, validateFields, CONFIG_RULES, isValidTierKey, percentToFraction, fractionToPercent,
} from './pricingValidation'

describe('pricing validation', () => {
  it('requires a value unless optional', () => {
    expect(validateNumber('', { max: 10 })).toBe('required')
    expect(validateNumber('  ', { max: 10, optional: true })).toBeNull()
    expect(validateNumber('abc', { max: 10 })).toBe('required')
  })

  it('refuses negatives and values over the ceiling', () => {
    expect(validateNumber('-1', { max: 10 })).toBe('negative')
    expect(validateNumber('11', { max: 10 })).toBe('tooBig')
    expect(validateNumber('10', { max: 10 })).toBeNull()
    expect(validateNumber('0', { max: 10 })).toBeNull()
  })

  it('reports a percentage message for the percentage fields', () => {
    const errors = validateFields(
      { base_price_per_student_month: '10', gst_rate_percent: '60', gst_cap: '', minimum_monthly: '0', annual_discount_percent: '95' },
      CONFIG_RULES,
    )
    expect(errors).toEqual({ gst_rate_percent: 'percent', annual_discount_percent: 'percent' })
  })

  it('accepts the default configuration', () => {
    const errors = validateFields(
      { base_price_per_student_month: '10', gst_rate_percent: '18', gst_cap: '50', minimum_monthly: '0', annual_discount_percent: '0' },
      CONFIG_RULES,
    )
    expect(errors).toEqual({})
  })

  it('checks plan codes', () => {
    expect(isValidTierKey('gold-plus')).toBe(true)
    expect(isValidTierKey('Gold')).toBe(false)
    expect(isValidTierKey('a b')).toBe(false)
    expect(isValidTierKey('')).toBe(false)
  })

  it('converts between percent and fraction without float noise', () => {
    expect(percentToFraction('18')).toBe(0.18)
    expect(percentToFraction('12.5')).toBe(0.125)
    expect(fractionToPercent('0.1800')).toBe('18')
    expect(fractionToPercent(0.125)).toBe('12.5')
  })
})
