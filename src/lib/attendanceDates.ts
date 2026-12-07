/** Local-time YYYY-MM-DD (toISOString would shift the day for timezones ahead of UTC). */
export function toLocalIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayIso(): string {
  return toLocalIso(new Date())
}

/** Earliest date a teacher may mark, given the school's backdating settings. */
export function earliestMarkableDate(allowBackdated: boolean, maxDays: number): string {
  if (!allowBackdated) {return todayIso()}
  const d = new Date()
  d.setDate(d.getDate() - Math.max(0, maxDays))
  return toLocalIso(d)
}

export function shortTime(t?: string): string {
  return t ? t.slice(0, 5) : ''
}
