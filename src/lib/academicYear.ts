/**
 * The academic year a person is LOOKING at (the year switcher in the admin header).
 * Only a PAST year is ever stored: the current year is the default and needs no choice. The browser remembers which
 * year, for which school; the API enforces the rest (a past year is read-only, see the API's academics/year_scope.py)
 * and ignores a year that is not this school's, so a stale value is harmless.
 */
import { getCurrentOrgSlug } from './orgSlug'

const KEY = 'viewing_academic_year'

export interface ViewingYear {
  id: string
  name: string
}

interface Stored extends ViewingYear {
  org: string
}

/** The past year being viewed in the current school, or null (the normal case). */
export function getViewingYear(): ViewingYear | null {
  try {
    const raw = localStorage.getItem(KEY)
    const value = raw ? (JSON.parse(raw) as Partial<Stored>) : null
    if (!value || !value.id || !value.name || value.org !== (getCurrentOrgSlug() ?? '')) {return null}
    return { id: value.id, name: value.name }
  } catch {
    return null
  }
}

/** Remember a past year to look at, or null to go back to the current year. */
export function setViewingYear(year: ViewingYear | null) {
  if (year === null) {
    localStorage.removeItem(KEY)
    return
  }
  localStorage.setItem(KEY, JSON.stringify({ ...year, org: getCurrentOrgSlug() ?? '' }))
}

export const viewingPastYear = (): boolean => getViewingYear() !== null
