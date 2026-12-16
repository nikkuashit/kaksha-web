/**
 * Offline pricing helper. A line-for-line mirror of kaksha-api tenants/pricing_engine.py
 * `compute_quote`, used ONLY when the API cannot be reached (the screens call the API quote
 * endpoints first). Exact integer arithmetic (BigInt) so it matches the API's Decimal results to
 * the paisa. Tested against the API golden numbers in pricingMath.test.ts.
 */
import type { Quote, QuoteLine, RoundingRule, MeteredChannel } from '../services/api/pricingApi'

type Num = number | string

export interface MathConfig {
  base_price_per_student_month: Num
  gst_rate: Num
  gst_cap: Num | null
  minimum_monthly: Num
  annual_discount_percent: Num
  rounding: RoundingRule
  currency?: string
  billing_enforced?: boolean
}

export interface MathTier {
  key: string
  label: string
  price_per_student_month: Num
  whatsapp_included_per_student: Num
  sms_included_per_student: Num
  voice_minutes_included_per_student: Num
  whatsapp_overage_rate: Num
  sms_overage_rate: Num
  voice_overage_rate_per_minute: Num
}

export interface MathModule { feature_key: string; label: string; price: Num }

export interface MathInput {
  studentCount: number
  config: MathConfig
  modules?: MathModule[]
  tier?: MathTier | null
  usage?: Partial<Record<MeteredChannel | 'in_app' | 'push', number>>
  customPricePerStudent?: Num | null
  notificationsEnabled?: boolean
  annual?: boolean
  period?: string | null
}

/** Decimal text/number -> integer scaled by 10^dp (round half up). */
function scaled(value: Num, dp: number): bigint {
  const n = typeof value === 'number' ? value : Number(value)
  const x = n * 10 ** dp
  return BigInt(Math.round(x + (x >= 0 ? 1e-7 : -1e-7)))
}

/** floor((a * 2 + b) / (2 * b)) : divide with round-half-up (non-negative a). */
function divRound(a: bigint, b: bigint): bigint {
  return (a * 2n + b) / (2n * b)
}

const toRupees = (paise: bigint): number => Number(paise) / 100
const ZERO = 0n

export const DEFAULT_MATH_CONFIG: MathConfig = {
  base_price_per_student_month: 10,
  gst_rate: 0.18,
  gst_cap: 50,
  minimum_monthly: 0,
  annual_discount_percent: 0,
  rounding: 'none',
  currency: 'INR',
  billing_enforced: false,
}

export function computeQuote(input: MathInput): Quote {
  const cfg = input.config
  const students = BigInt(Math.max(Math.trunc(input.studentCount || 0), 0))
  const usage = input.usage ?? {}
  const notes: string[] = []
  const lines: { line: Omit<QuoteLine, 'amount'>; paise: bigint }[] = []
  const add = (kind: QuoteLine['kind'], key: string, label: string, quantity: number | null,
    unit: number | null, paise: bigint, extra: Partial<QuoteLine> = {}) =>
    lines.push({ line: { kind, key, label, quantity, unit_price: unit, ...extra }, paise })

  const tier = input.tier ?? null
  const tierInUse = tier && input.notificationsEnabled !== false ? tier : null
  if (tier && input.notificationsEnabled === false) {notes.push('notification_tier_ignored_module_off')}
  const n = Number(students)

  let perStudent: bigint
  if (input.customPricePerStudent !== null && input.customPricePerStudent !== undefined) {
    perStudent = scaled(input.customPricePerStudent, 2)
    add('custom_rate', 'custom', 'Agreed price per student', n, Number(perStudent) / 100, perStudent * students)
    notes.push('custom_price_replaces_base_modules_tier')
  } else {
    perStudent = scaled(cfg.base_price_per_student_month, 2)
    add('base', 'base', 'Base price', n, Number(perStudent) / 100, perStudent * students)
    for (const m of input.modules ?? []) {
      const price = scaled(m.price, 2)
      perStudent += price
      if (price !== ZERO) {add('module', m.feature_key, m.label, n, Number(price) / 100, price * students)}
    }
    if (tierInUse) {
      const price = scaled(tierInUse.price_per_student_month, 2)
      perStudent += price
      if (price !== ZERO) {add('notification_tier', tierInUse.key, tierInUse.label, n, Number(price) / 100, price * students)}
    }
  }

  const usageRows = {} as NonNullable<Quote['usage']>
  for (const ch of ['in_app', 'push'] as const) {
    usageRows[ch] = { used: usage[ch] ?? 0, included: null, overage_units: 0, overage_amount: 0, unlimited: true }
  }
  const spec: Record<MeteredChannel, [keyof MathTier, keyof MathTier, string]> = {
    whatsapp: ['whatsapp_included_per_student', 'whatsapp_overage_rate', 'WhatsApp messages over allowance'],
    sms: ['sms_included_per_student', 'sms_overage_rate', 'SMS over allowance'],
    voice: ['voice_minutes_included_per_student', 'voice_overage_rate_per_minute', 'Voice minutes over allowance'],
  }
  for (const ch of ['whatsapp', 'sms', 'voice'] as const) {
    const used = Math.max(Math.trunc(usage[ch] ?? 0), 0)
    const [allowKey, rateKey, label] = spec[ch]
    const includedMilli = tier ? scaled(tier[allowKey], 3) * students : ZERO // x1000 units
    const rate4 = tier ? scaled(tier[rateKey], 4) : ZERO // x10000
    let overMilli = BigInt(used) * 1000n - includedMilli
    if (overMilli < ZERO) {overMilli = ZERO}
    const paise = divRound(overMilli * rate4 * 100n, 1000n * 10000n)
    usageRows[ch] = {
      used,
      included: Number(includedMilli) / 1000,
      overage_units: Number(overMilli) / 1000,
      rate: Number(rate4) / 10000,
      overage_amount: toRupees(paise),
      unlimited: false,
    }
    if (paise !== ZERO) {add('overage', ch, label, Number(overMilli) / 1000, Number(rate4) / 10000, paise)}
  }

  let subtotal = lines.reduce((s, l) => s + l.paise, ZERO)

  const pct = scaled(cfg.annual_discount_percent, 2) // percent x100
  if (input.annual && pct > ZERO) {
    const recurring = lines.filter((l) => l.line.kind !== 'overage').reduce((s, l) => s + l.paise, ZERO)
    const discount = divRound(recurring * pct, 10000n)
    if (discount !== ZERO) {
      add('annual_discount', 'annual_discount', 'Annual plan discount', Number(pct) / 100, null, -discount)
      subtotal -= discount
    }
  }

  const minimum = scaled(cfg.minimum_monthly, 2)
  if (subtotal < minimum) {
    add('minimum_adjustment', 'minimum', 'Minimum monthly charge', 1, Number(minimum) / 100, minimum - subtotal)
    subtotal = minimum
  }

  const rate4 = scaled(cfg.gst_rate, 4)
  let gst = divRound(subtotal * rate4, 10000n)
  let capped = false
  const cap = cfg.gst_cap === null || cfg.gst_cap === undefined ? null : scaled(cfg.gst_cap, 2)
  if (cap !== null && gst > cap) {
    gst = cap
    capped = true
  }
  add('gst', 'gst', 'GST', Number(rate4) / 10000, null, gst, { capped })

  let total = subtotal + gst
  if (cfg.rounding === 'nearest_rupee' || cfg.rounding === 'up_rupee') {
    const rupee = cfg.rounding === 'nearest_rupee' ? (total + 50n) / 100n : (total + 99n) / 100n
    const adj = rupee * 100n - total
    if (adj !== ZERO) {
      add('rounding', 'rounding', 'Rounding', 1, null, adj)
      total += adj
    }
  }

  const enforced = !!cfg.billing_enforced
  const quote: Quote = {
    period: input.period ?? null,
    currency: cfg.currency ?? 'INR',
    student_count: n,
    billing_cycle: input.annual ? 'annual' : 'monthly',
    per_student_rate: toRupees(perStudent),
    lines: lines.map((l) => ({ ...l.line, amount: toRupees(l.paise) })),
    subtotal: toRupees(subtotal),
    gst_rate: Number(rate4) / 10000,
    gst_cap: cap === null ? null : toRupees(cap),
    gst_amount: toRupees(gst),
    gst_capped: capped,
    total: toRupees(total),
    would_be_payable: toRupees(total),
    amount_payable: enforced ? toRupees(total) : 0,
    billing_enforced: enforced,
    usage: usageRows,
    notes,
  }
  if (input.annual) {quote.annual_equivalent = toRupees(total * 12n)}
  return quote
}
