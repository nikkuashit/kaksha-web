/**
 * Company console sidebar: one link per SECTION (Overview, Customers, Sales, Accounts, Company). The pages of the
 * active section are the tabs under the header (SectionTabs). A section's link opens the last tab visited in this
 * browser session, else its first tab. Off-canvas drawer below the md breakpoint. Needs no query client.
 */
import { useEffect, useMemo } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { PRODUCT_NAME } from '../../lib/branding'
import type { NavSection } from './navTypes'
import { resolvePlatformNav } from './platformNav'

const LAST_TAB_KEY = 'platform_section_last_tab'

function loadLastTabs(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_TAB_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

const linkClass = (active: boolean) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
    active ? 'bg-primary font-medium text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`

interface Props {
  sections: NavSection[]
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function PlatformSidebar({ sections, mobileOpen, onCloseMobile }: Props) {
  const { t } = useTranslation(['platform', 'common'])
  const { pathname } = useLocation()
  const active = useMemo(() => resolvePlatformNav(sections, pathname), [sections, pathname])

  // Remember the last tab of each section for this browser session.
  useEffect(() => {
    if (!active) {
      return
    }
    try {
      const tabs = loadLastTabs()
      tabs[active.section.id] = active.item.href
      sessionStorage.setItem(LAST_TAB_KEY, JSON.stringify(tabs))
    } catch {
      // storage unavailable: the section's first tab is used instead
    }
  }, [active])

  // Close the drawer after navigating on a phone.
  useEffect(() => {
    onCloseMobile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // The remembered tab counts only while this person may still open it (their role may have changed).
  const targetFor = (section: NavSection): string => {
    const last = loadLastTabs()[section.id]
    return last && section.items.some((i) => i.href === last) ? last : section.href
  }

  return (
    <>
      {mobileOpen && <button type="button" tabIndex={-1} aria-label={t('common:close')} className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onCloseMobile} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-white transition-transform md:static md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight text-primary">{PRODUCT_NAME}</p>
            <p className="text-[11px] leading-tight text-muted-foreground">{t('platform:layout.byline')}</p>
          </div>
          <button type="button" className="rounded-lg p-2 hover:bg-muted md:hidden" aria-label={t('platform:layout.closeMenu')} onClick={onCloseMobile}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <nav aria-label={t('platform:layout.mainNavigation')} className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {sections.map((section) => {
            const Icon = section.icon
            const isActive = active?.section.id === section.id
            return (
              <Link key={section.id} to={targetFor(section)} aria-current={isActive ? 'page' : undefined} className={linkClass(isActive)}>
                <Icon className="h-5 w-5 flex-shrink-0" aria-hidden />
                <span className="truncate">{t(`platform:${section.label}`, { defaultValue: section.fallback })}</span>
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
