/**
 * Shared display formatters. Everything reads the school's locale (lib/locale.ts), so a school in the UAE sees
 * AED and Dubai dates while an Indian school keeps rupees and 12,34,567 grouping. Never hard-code a currency
 * symbol or a locale tag in a component: call these.
 */
import i18n from './i18n'
import { languageInfo } from './languages'
import { getLocale, intlLocale } from './locale'

const INR = 'INR'

function toNumber(amount: unknown): number {
  if (typeof amount === 'number') { return amount }
  if (typeof amount === 'string') {
    return Number(amount.replace(/[₹,\s]/g, ''))
  }
  return NaN
}

interface MoneyOptions {
  /** Always show two decimals (receipts, ledgers). */
  decimals?: boolean
  /** Force a currency (e.g. the company's own INR billing). Default: the school's currency. */
  currency?: string
  /** Force the number-formatting locale (default: the person's language + the school's country). */
  locale?: string
}

/** formatMoney(1234567) -> "₹12,34,567" (India) or "AED 1,234,567" (UAE). Null/undefined/NaN render as zero. */
export function formatMoney(amount: number | string | null | undefined, opts: MoneyOptions = {}): string {
  const n = toNumber(amount)
  const safe = Number.isFinite(n) ? n : 0
  const fixed = opts.decimals ? 2 : undefined
  return new Intl.NumberFormat(opts.locale ?? intlLocale(), {
    style: 'currency',
    currency: opts.currency ?? getLocale().currency,
    minimumFractionDigits: fixed ?? 0,
    maximumFractionDigits: 2,
  }).format(safe)
}

/**
 * Rupees, always. Use only for the company's own billing (plans, invoices), which is priced in INR whatever the
 * school's country. For a school's own money (fees, payments) use formatMoney.
 */
export function formatINR(amount: number | string | null | undefined, opts?: { decimals?: boolean }): string {
  return formatMoney(amount, { ...opts, currency: INR, locale: `${languageInfo(i18n.resolvedLanguage ?? i18n.language).code}-IN` })
}

export function formatNumber(value: number | null | undefined, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocale(), opts).format(Number.isFinite(value) ? (value as number) : 0)
}

export function formatPercent(fraction: number | null | undefined, digits = 0): string {
  return formatNumber(fraction ?? 0, { style: 'percent', maximumFractionDigits: digits })
}

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') { return null }
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** "30 Nov 2026" in the person's language and the school's country. Returns "-" for missing or invalid input. */
export function formatDate(value: string | number | Date | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value)
  if (!d) { return '-' }
  return d.toLocaleDateString(intlLocale(), opts ?? { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Date and time in the SCHOOL's time zone, e.g. "30 Nov 2026, 2:15 pm". */
export function formatDateTime(value: string | number | Date | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value)
  if (!d) { return '-' }
  return d.toLocaleString(intlLocale(), { timeZone: getLocale().timezone, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', ...opts })
}

/** Time of day in the school's time zone, e.g. "2:15 pm". */
export function formatTime(value: string | number | Date | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  const d = toDate(value)
  if (!d) { return '-' }
  return d.toLocaleTimeString(intlLocale(), { timeZone: getLocale().timezone, hour: 'numeric', minute: '2-digit', ...opts })
}

/** Just the currency symbol of the school ("₹", "AED", "$"), for labels like "Amount (₹)". */
export function currencySymbol(currency: string = getLocale().currency): string {
  const part = new Intl.NumberFormat(intlLocale(), { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')
  return part?.value ?? currency
}
