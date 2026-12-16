/** Client-side checks for the platform admin pricing forms (the API re-validates everything). */

export type PriceError = 'required' | 'negative' | 'tooBig' | 'percent' | null

export interface NumberRule {
  /** Largest allowed value. */
  max: number
  /** Empty is allowed (for example "no GST cap"). */
  optional?: boolean
}

export function validateNumber(raw: string, rule: NumberRule): PriceError {
  const text = raw.trim()
  if (text === '') {return rule.optional ? null : 'required'}
  const n = Number(text)
  if (!Number.isFinite(n)) {return 'required'}
  if (n < 0) {return 'negative'}
  if (n > rule.max) {return 'tooBig'}
  return null
}

export const CONFIG_RULES = {
  base_price_per_student_month: { max: 10000 },
  gst_rate_percent: { max: 50 },
  gst_cap: { max: 1_000_000, optional: true },
  minimum_monthly: { max: 10000 },
  annual_discount_percent: { max: 90 },
} as const satisfies Record<string, NumberRule>

export const TIER_RULES = {
  price_per_student_month: { max: 10000 },
  whatsapp_included_per_student: { max: 100000 },
  sms_included_per_student: { max: 100000 },
  voice_minutes_included_per_student: { max: 100000 },
  whatsapp_overage_rate: { max: 1000 },
  sms_overage_rate: { max: 1000 },
  voice_overage_rate_per_minute: { max: 1000 },
} as const satisfies Record<string, NumberRule>

export const MODULE_PRICE_RULE: NumberRule = { max: 10000 }

/** Validate a record of text values against rules; returns only the fields with a problem. */
export function validateFields(values: Record<string, string>, rules: Record<string, NumberRule>): Record<string, PriceError> {
  const out: Record<string, PriceError> = {}
  for (const [field, rule] of Object.entries(rules)) {
    const err = validateNumber(values[field] ?? '', rule)
    const percentField = field === 'gst_rate_percent' || field === 'annual_discount_percent'
    if (err === 'tooBig' && percentField) {out[field] = 'percent'}
    else if (err) {out[field] = err}
  }
  return out
}

export const isValidTierKey = (key: string): boolean => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)

/** Round to avoid float noise when turning a percentage into the API's fraction (18 -> 0.18). */
export const percentToFraction = (percent: string): number => Math.round(Number(percent) * 100) / 10000
export const fractionToPercent = (fraction: number | string): string => String(Math.round(Number(fraction) * 10000) / 100)
