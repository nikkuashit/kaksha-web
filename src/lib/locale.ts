/**
 * The school's locale: country, time zone, currency, weekend and default language, served by the API
 * (GET /tenants/branding/ -> organization.locale). Nothing in the UI should assume a country: money, dates and
 * "today" all read from here (see lib/format.ts).
 *
 * It is a plain module-level store so formatter functions work anywhere (components, helpers, print HTML).
 * main.tsx waits for `localeReady` before the first paint, using a per-school cache so repeat visits are instant;
 * the settings screen reloads the page after a change.
 */
import { fetchBranding } from './branding'
import { getCurrentOrgSlug } from './orgSlug'
import i18n from './i18n'
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, isSupported, languageInfo } from './languages'

export interface SchoolLocale {
  country_code: string
  timezone: string
  language: string
  direction: 'ltr' | 'rtl'
  currency: string
  /** Python-style weekdays with no school: Mon=0 ... Sun=6. */
  weekend_days: number[]
}

/** Used until a school's own locale is known (landing pages, company console): the product's home market. */
export const DEFAULT_LOCALE: SchoolLocale = {
  country_code: 'IN',
  timezone: 'Asia/Kolkata',
  language: DEFAULT_LANGUAGE,
  direction: 'ltr',
  currency: 'INR',
  weekend_days: [6],
}

const CACHE_PREFIX = 'kaksha.locale.'
const WAIT_MS = 2500
let current: SchoolLocale = DEFAULT_LOCALE

export function getLocale(): SchoolLocale {
  return current
}

export function setLocale(next: Partial<SchoolLocale> | null | undefined): void {
  current = { ...DEFAULT_LOCALE, ...(next ?? {}) }
}

function readCache(slug: string | null | undefined): SchoolLocale | null {
  if (!slug) { return null }
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + slug)
    return raw ? ({ ...DEFAULT_LOCALE, ...(JSON.parse(raw) as Partial<SchoolLocale>) }) : null
  } catch { return null }
}

function writeCache(slug: string | null | undefined, value: SchoolLocale): void {
  if (!slug) { return }
  try { localStorage.setItem(CACHE_PREFIX + slug, JSON.stringify(value)) } catch { /* private mode: fine */ }
}

/** Loads the school's locale (cache first). Never rejects; a slow or failed API falls back to the default. */
export function loadLocale(): Promise<void> {
  const slug = getCurrentOrgSlug()
  const cached = readCache(slug)
  if (cached) { current = cached }
  const fresh = fetchBranding().then((b) => {
    const loc = b.organization?.locale
    if (loc) {
      setLocale(loc)
      writeCache(slug, current)
    }
  })
  // With a cache we do not wait (a changed setting shows on the next load); without one, wait briefly.
  return cached ? Promise.resolve() : Promise.race([fresh, new Promise<void>((r) => setTimeout(r, WAIT_MS))]).catch(() => undefined)
}

/** After an admin changes the settings: remember them for the next page load. */
export function rememberLocale(next: SchoolLocale): void {
  setLocale(next)
  writeCache(getCurrentOrgSlug(), current)
}

/** Use the school's default language for people who have not chosen one themselves. */
export async function applySchoolLanguage(): Promise<void> {
  const chosen = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  if (chosen || !isSupported(current.language)) { return }
  if (languageInfo(i18n.resolvedLanguage ?? i18n.language).code !== current.language) {
    await i18n.changeLanguage(current.language)
    // changeLanguage saves the language as if the person chose it; forget that so a later school change still applies.
    localStorage.removeItem(LANGUAGE_STORAGE_KEY)
  }
}

/** BCP-47 tag for Intl: the person's UI language with the school's country ("hi-IN", "en-AE"). */
export function intlLocale(): string {
  const lang = languageInfo(i18n.resolvedLanguage ?? i18n.language).code
  return `${lang}-${current.country_code}`
}

/** Today as YYYY-MM-DD in the SCHOOL's time zone (toISOString would give the UTC day, wrong for hours after midnight). */
export function schoolTodayIso(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: current.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

/** True if this date falls on one of the school's weekend days. */
export function isSchoolWeekend(date: Date): boolean {
  const pyWeekday = (date.getDay() + 6) % 7 // JS Sun=0 -> Python Mon=0..Sun=6
  return current.weekend_days.includes(pyWeekday)
}
