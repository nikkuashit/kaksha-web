/** Date helpers for leave. Dates are plain calendar days (YYYY-MM-DD); never shifted by time zone. */

const asUtc = (iso: string) => new Date(`${iso}T00:00:00Z`)

export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysIso(iso: string, days: number): string {
  const d = asUtc(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** "12-14 Dec" / "28 Dec - 2 Jan" / "12 Dec" in the active language. */
export function formatLeaveRange(from: string, to: string, language = 'en'): string {
  const locale = language.startsWith('hi') ? 'hi-IN' : 'en-IN'
  const part = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(asUtc(iso))
  if (Number.isNaN(asUtc(from).getTime()) || Number.isNaN(asUtc(to).getTime())) {return `${from} - ${to}`}
  const full = (iso: string) => part(iso, { day: 'numeric', month: 'short' })
  if (from === to) {return full(from)}
  const a = asUtc(from)
  const b = asUtc(to)
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${part(from, { day: 'numeric' })}-${full(to)}`
  }
  return `${full(from)} - ${full(to)}`
}

export function formatDay(iso: string, language = 'en'): string {
  if (Number.isNaN(asUtc(iso).getTime())) {return ''}
  const locale = language.startsWith('hi') ? 'hi-IN' : 'en-IN'
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(asUtc(iso))
}
