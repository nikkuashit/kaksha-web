import { describe, it, expect } from 'vitest'
import { computeQuote, DEFAULT_MATH_CONFIG, type MathTier } from './pricingMath'

// The same fixtures and expected numbers as kaksha-api tests/pricing/test_engine.py.
const TIER: MathTier = {
  key: 'standard', label: 'Standard', price_per_student_month: 4,
  whatsapp_included_per_student: 3, sms_included_per_student: 2, voice_minutes_included_per_student: 0.1,
  whatsapp_overage_rate: 0.35, sms_overage_rate: 0.22, voice_overage_rate_per_minute: 1.25,
}
const MODS = [
  { feature_key: 'transport', label: 'Transport', price: 2 },
  { feature_key: 'hr', label: 'HR', price: 3 },
]
const kinds = (q: ReturnType<typeof computeQuote>) => q.lines.map((l) => l.kind)

describe('computeQuote matches the API golden numbers', () => {
  it('100 students base only is today: 1000 + GST 50 = 1050', () => {
    const q = computeQuote({ studentCount: 100, config: DEFAULT_MATH_CONFIG })
    expect([q.subtotal, q.gst_amount, q.total]).toEqual([1000, 50, 1050])
    expect(q.gst_capped).toBe(true)
    expect(q.amount_payable).toBe(0)
    expect(q.would_be_payable).toBe(1050)
  })

  it.each([
    [0, 0, 0, 0],
    [14, 140, 25.2, 165.2],
    [100, 1000, 50, 1050],
    [300, 3000, 50, 3050],
    [1000, 10000, 50, 10050],
  ])('%i students: subtotal %d, GST %d, total %d', (n, subtotal, gst, total) => {
    const q = computeQuote({ studentCount: n, config: DEFAULT_MATH_CONFIG })
    expect([q.subtotal, q.gst_amount, q.total]).toEqual([subtotal, gst, total])
  })

  it('adds modules and a tier (GST uncapped): 100 x (10+2+3+4) = 1900, GST 342, total 2242', () => {
    const q = computeQuote({ studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, gst_cap: null }, modules: MODS, tier: TIER })
    expect(kinds(q)).toEqual(['base', 'module', 'module', 'notification_tier', 'gst'])
    expect([q.per_student_rate, q.subtotal, q.gst_amount, q.total]).toEqual([19, 1900, 342, 2242])
  })

  it('bills only the usage beyond the allowance', () => {
    const q = computeQuote({
      studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, gst_cap: null }, tier: TIER,
      usage: { whatsapp: 450, sms: 200, voice: 14, push: 9999, in_app: 5 },
    })
    const over = Object.fromEntries(q.lines.filter((l) => l.kind === 'overage').map((l) => [l.key, l.amount]))
    expect(over).toEqual({ whatsapp: 52.5, voice: 5 })
    expect(q.usage?.sms.overage_units).toBe(0)
    expect(q.usage?.push.unlimited).toBe(true)
    expect(q.subtotal).toBe(1000 + 400 + 57.5)
  })

  it('a custom price replaces base, modules and tier but not overage', () => {
    const q = computeQuote({
      studentCount: 100, config: DEFAULT_MATH_CONFIG, modules: MODS, tier: TIER,
      customPricePerStudent: 7, usage: { whatsapp: 301 },
    })
    expect(kinds(q)).toEqual(['custom_rate', 'overage', 'gst'])
    expect(q.lines[0].amount).toBe(700)
    expect(q.lines[1].amount).toBe(0.35)
  })

  it('ignores the tier when the notifications module is off', () => {
    const q = computeQuote({ studentCount: 10, config: DEFAULT_MATH_CONFIG, tier: TIER, notificationsEnabled: false })
    expect(kinds(q)).not.toContain('notification_tier')
    expect(q.notes).toContain('notification_tier_ignored_module_off')
  })

  it('discounts only the recurring lines on an annual plan', () => {
    const q = computeQuote({
      studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, annual_discount_percent: 10, gst_cap: null },
      tier: TIER, usage: { whatsapp: 400 }, annual: true,
    })
    expect(q.lines.find((l) => l.kind === 'annual_discount')?.amount).toBe(-140)
    expect(q.annual_equivalent).toBeCloseTo(q.total * 12, 2)
    const monthly = computeQuote({ studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, annual_discount_percent: 10 } })
    expect(kinds(monthly)).not.toContain('annual_discount')
  })

  it('tops up to the minimum before GST', () => {
    const q = computeQuote({ studentCount: 5, config: { ...DEFAULT_MATH_CONFIG, minimum_monthly: 100 } })
    expect([q.subtotal, q.gst_amount, q.total]).toEqual([100, 18, 118])
  })

  it.each([
    ['none', 165.2],
    ['nearest_rupee', 165],
    ['up_rupee', 166],
  ] as const)('rounding %s gives %d', (rounding, total) => {
    expect(computeQuote({ studentCount: 14, config: { ...DEFAULT_MATH_CONFIG, rounding } }).total).toBe(total)
  })

  it('exposes the payable amount once billing is enforced', () => {
    const q = computeQuote({ studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, billing_enforced: true } })
    expect(q.amount_payable).toBe(1050)
  })

  it('accepts decimal strings as the API form sends them', () => {
    const q = computeQuote({ studentCount: 3, config: { ...DEFAULT_MATH_CONFIG, base_price_per_student_month: '12.50' } })
    expect(q.subtotal).toBe(37.5)
  })

  it('keeps total equal to the sum of its lines and never negative', () => {
    for (const n of [0, 1, 7, 99, 250, 4000]) {
      for (const annual of [false, true]) {
        const q = computeQuote({
          studentCount: n, modules: MODS, tier: TIER, annual,
          config: { ...DEFAULT_MATH_CONFIG, annual_discount_percent: 90, rounding: 'nearest_rupee' },
          usage: { whatsapp: 12345, sms: 77, voice: 5 },
        })
        const sum = q.lines.reduce((s, l) => s + l.amount, 0)
        expect(q.total).toBeCloseTo(sum, 6)
        expect(q.total).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('clamps negative or fractional student counts', () => {
    expect(computeQuote({ studentCount: -5, config: DEFAULT_MATH_CONFIG }).total).toBe(0)
    expect(computeQuote({ studentCount: 10.9, config: DEFAULT_MATH_CONFIG }).student_count).toBe(10)
  })
})
