/**
 * Pure helpers for the group (chain) screens: attention rules, sorting, slug hints.
 */
import axios from 'axios'
import type { GroupDashboardSchool } from '../../services/api/groupsApi'

/** A school needs attention below these levels (plain numbers so they can be explained to owners). */
export const LOW_COLLECTION_PERCENT = 60
export const LOW_ATTENDANCE_PERCENT = 80

export type AttentionReason = 'lowCollection' | 'lowAttendance' | 'notMarked'

export function attentionReasons(s: GroupDashboardSchool): AttentionReason[] {
  const reasons: AttentionReason[] = []
  if (s.fees_billed > 0 && s.collection_percent < LOW_COLLECTION_PERCENT) {
    reasons.push('lowCollection')
  }
  if (s.attendance_percent_today !== null && s.attendance_percent_today < LOW_ATTENDANCE_PERCENT) {
    reasons.push('lowAttendance')
  }
  if (s.sections_not_marked > 0) {
    reasons.push('notMarked')
  }
  return reasons
}

export type SortKey =
  | 'name'
  | 'students'
  | 'attendance_percent_today'
  | 'sections_not_marked'
  | 'fees_billed'
  | 'fees_collected'
  | 'fees_outstanding'
  | 'collection_percent'
  | 'chronic_absent_students'
export type SortDir = 'asc' | 'desc'

/** Stable sort; schools with no value (e.g. attendance not yet marked) always go last. */
export function sortSchools(
  schools: GroupDashboardSchool[],
  key: SortKey,
  dir: SortDir,
): GroupDashboardSchool[] {
  const value = (s: GroupDashboardSchool): string | number | null =>
    key === 'name' ? s.name.toLowerCase() : key === 'attendance_percent_today' ? s.attendance_percent_today : s[key]
  const sign = dir === 'asc' ? 1 : -1
  return schools
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const va = value(a.s)
      const vb = value(b.s)
      if (va === null && vb === null) {return a.i - b.i}
      if (va === null) {return 1}
      if (vb === null) {return -1}
      if (va < vb) {return -sign}
      if (va > vb) {return sign}
      return a.i - b.i
    })
    .map((x) => x.s)
}

export const SLUG_MIN = 3
export const SLUG_MAX = 30
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export type SlugProblem = 'empty' | 'tooShort' | 'tooLong' | 'badChars' | 'taken'

/** Live check of a school web address; null means it looks fine. */
export function slugProblem(slug: string, takenSlugs: string[] = []): SlugProblem | null {
  if (!slug) {return 'empty'}
  if (slug.length < SLUG_MIN) {return 'tooShort'}
  if (slug.length > SLUG_MAX) {return 'tooLong'}
  if (!SLUG_PATTERN.test(slug)) {return 'badChars'}
  if (takenSlugs.includes(slug)) {return 'taken'}
  return null
}

/** "St. Mary's Public School" -> "st-marys-public-school" */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, '')
}

export const TENANT_BASE_DOMAIN =
  (import.meta.env.VITE_TENANT_BASE_DOMAIN as string | undefined) ?? 'kaksha.curiositydesk.com'

export function percentLabel(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : `${Math.round(value)}%`
}

/** First readable message from a DRF error body, else the fallback. */
export function apiErrorText(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as unknown
    if (typeof data === 'string' && data.length < 200) {return data}
    if (data && typeof data === 'object') {
      for (const value of Object.values(data as Record<string, unknown>)) {
        const first = Array.isArray(value) ? value[0] : value
        if (typeof first === 'string') {return first}
      }
    }
  }
  return fallback
}
