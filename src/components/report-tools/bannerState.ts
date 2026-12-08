import type { ActiveBanner } from '@/services/api/reportToolsApi'

export const DISMISS_KEY = 'dismissed_banners'

/** Dismissed ids live in sessionStorage: gone for this browser session only. */
export function readDismissed(): string[] {
  try {
    const raw = JSON.parse(sessionStorage.getItem(DISMISS_KEY) ?? '[]') as unknown
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function writeDismissed(ids: string[]) {
  try { sessionStorage.setItem(DISMISS_KEY, JSON.stringify(ids)) } catch { /* private mode: dismissal lasts until reload */ }
}

/** Critical banners can never be hidden, even if an id was stored. */
export function visibleBanners(banners: ActiveBanner[], dismissed: string[]): ActiveBanner[] {
  return banners.filter((b) => !b.dismissible || !dismissed.includes(b.id))
}

/** ISO -> value for <input type="datetime-local"> in local time. */
export const toLocalInput = (iso: string | null): string => {
  if (!iso) {return ''}
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) {return ''}
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export const fromLocalInput = (v: string): string | null => (v ? new Date(v).toISOString() : null)

