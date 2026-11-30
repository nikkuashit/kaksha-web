/** Shared display formatters. Money is always shown in en-IN grouping (12,34,567). */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const inrFixedFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function toNumber(amount: unknown): number {
  if (typeof amount === 'number') return amount
  if (typeof amount === 'string') {
    const n = Number(amount.replace(/[₹,\s]/g, ''))
    return n
  }
  return NaN
}

/** formatINR(1234567) -> "₹12,34,567". Null/undefined/NaN render as "₹0". */
export function formatINR(amount: number | string | null | undefined, opts?: { decimals?: boolean }): string {
  const n = toNumber(amount)
  const safe = Number.isFinite(n) ? n : 0
  const body = (opts?.decimals ? inrFixedFormatter : inrFormatter).format(Math.abs(safe))
  return `${safe < 0 ? '-' : ''}₹${body}`
}

/** Formats a date as "30 Nov 2026". Returns "-" for missing or invalid input. */
export function formatDate(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined || value === '') return '-'
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
