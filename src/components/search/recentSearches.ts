/** Last few search terms, kept in localStorage (wiped on logout via clearSession in lib/http.ts). */
export const RECENT_SEARCHES_KEY = 'kaksha.search.recent'
const MAX_RECENT = 5

export function loadRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]') as unknown
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export function saveRecent(term: string): string[] {
  const clean = term.trim()
  if (clean.length < 2) {return loadRecent()}
  const next = [clean, ...loadRecent().filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT)
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked: recents are optional */
  }
  return next
}
