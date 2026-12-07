/**
 * Shared navigation model for "section + sub-navigation" shells.
 * The sidebar lists sections; the active section's items render as tabs
 * (SectionTabs). Used by the admin shell today; portal shells can adopt it later.
 */

import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  id: string
  /** i18n key (nav namespace), e.g. `adminNav.item.students` */
  label: string
  /** English fallback shown when the key is missing */
  fallback: string
  href: string
  icon?: LucideIcon
  /** Extra path prefixes that keep this item active (detail pages etc.) */
  match?: string[]
  superAdminOnly?: boolean
}

export interface NavSection {
  id: string
  label: string
  fallback: string
  icon: LucideIcon
  /** Landing page: always the first item's href */
  href: string
  items: NavItem[]
}

export interface ActiveNav {
  section: NavSection
  item: NavItem
}

function normalize(pathname: string): string {
  const p = pathname.split(/[?#]/)[0]
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

function prefixMatches(path: string, prefix: string): boolean {
  if (prefix === '/') {
    return path === '/'
  }
  return path === prefix || path.startsWith(`${prefix}/`)
}

/**
 * Finds the section/item that owns `pathname`. The longest matching prefix
 * (item href or one of its `match` entries) wins. An item whose href equals
 * `rootHref` (e.g. `/admin`) only matches exactly, never as a prefix.
 */
export function resolveActiveNav(
  sections: NavSection[],
  pathname: string,
  rootHref?: string
): ActiveNav | null {
  const path = normalize(pathname)
  let best: (ActiveNav & { length: number }) | null = null
  for (const section of sections) {
    for (const item of section.items) {
      for (const prefix of [item.href, ...(item.match ?? [])]) {
        const exactOnly = prefix === rootHref
        const hit = exactOnly ? path === prefix : prefixMatches(path, prefix)
        if (hit && (!best || prefix.length > best.length)) {
          best = { section, item, length: prefix.length }
        }
      }
    }
  }
  return best ? { section: best.section, item: best.item } : null
}
