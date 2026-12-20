/**
 * AdminSidebar
 * Single-level list of the primary admin sections. Each section's own pages
 * are shown as tabs (SectionTabs). Collapsible to an icon rail; renders as an
 * off-canvas drawer below the md breakpoint.
 */

import { useEffect, useMemo } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronUp, PanelLeftClose, PanelLeftOpen, Star, X } from 'lucide-react'
import { useFavorites } from '../../../hooks/useFavorites'
import type { NavSection } from '../navTypes'
import { resolveAdminNav } from './adminNav'
import { SchoolLogo } from '../../branding/SchoolLogo'

const LAST_TAB_KEY = 'admin_section_last_tab'

function loadLastTabs(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_TAB_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

interface AdminSidebarProps {
  sections: NavSection[]
  collapsed: boolean
  onToggleCollapsed: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  userName: string
  userRole: string
  userInitials: string
  avatarUrl?: string
  orgName?: string
  /** School logo URL; the school's initial letter shows when missing or broken. */
  logoUrl?: string | null
}

const linkBase =
  'flex items-center gap-3 rounded-lg text-sm px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

export function AdminSidebar({
  sections,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  userName,
  userRole,
  userInitials,
  avatarUrl,
  orgName,
  logoUrl,
}: AdminSidebarProps) {
  const schoolName = orgName || 'Kaksha'
  const { pathname } = useLocation()
  const { t } = useTranslation(['nav', 'common'])
  const label = (entry: { label: string; fallback: string }) =>
    t(`nav:${entry.label}`, { defaultValue: entry.fallback })

  // On the mobile drawer the labels are always shown, even if desktop is collapsed.
  const compact = collapsed && !mobileOpen

  const active = useMemo(() => resolveAdminNav(sections, pathname), [sections, pathname])

  // Pinned pages. They are resolved against the sections THIS person may open, so a stale or hand-made pin can never
  // show a page their role cannot reach.
  const favorites = useFavorites()
  const pinned = useMemo(() => {
    const all = sections.flatMap((s) => s.items)
    return favorites.ids.map((id) => all.find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => !!i)
  }, [sections, favorites.ids])

  // Remember the last visited tab per section for this browser session.
  useEffect(() => {
    if (!active) {
      return
    }
    try {
      const tabs = loadLastTabs()
      tabs[active.section.id] = active.item.href
      sessionStorage.setItem(LAST_TAB_KEY, JSON.stringify(tabs))
    } catch {
      // storage unavailable: landing page is used instead
    }
  }, [active])

  // Close the drawer after navigating on mobile.
  useEffect(() => {
    onCloseMobile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const targetFor = (section: NavSection): string => {
    const last = loadLastTabs()[section.id]
    return last && section.items.some((i) => i.href === last) ? last : section.href
  }

  const renderSection = (section: NavSection) => {
    const Icon = section.icon
    const isActive = active?.section.id === section.id
    return (
      <Link
        key={section.id}
        to={targetFor(section)}
        aria-current={isActive ? 'page' : undefined}
        title={compact ? label(section) : undefined}
        aria-label={compact ? label(section) : undefined}
        className={`${linkBase} ${compact ? 'justify-center' : ''} ${
          isActive
            ? 'bg-primary text-primary-foreground font-medium shadow-sm'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        {!compact && <span className="truncate">{label(section)}</span>}
      </Link>
    )
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onCloseMobile}
          aria-hidden
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 md:static md:z-auto bg-white border-r border-border flex flex-col transition-all duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${compact ? 'md:w-20' : 'md:w-64'} w-64`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-border flex-shrink-0">
          {compact ? (
            <SchoolLogo url={logoUrl} name={schoolName} size={36} eager />
          ) : (
            <div className="min-w-0 flex items-center gap-3">
              <SchoolLogo url={logoUrl} name={schoolName} size={36} decorative eager />
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-primary leading-tight truncate">
                  {schoolName}
                </h1>
                <p className="text-[11px] text-muted-foreground leading-tight">{t('nav:brand.byline')}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={mobileOpen ? onCloseMobile : onToggleCollapsed}
            aria-label={
              mobileOpen
                ? t('nav:header.closeMenu')
                : collapsed
                  ? t('nav:header.expandSidebar')
                  : t('nav:header.collapseSidebar')
            }
            className="p-2 hover:bg-muted rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : collapsed ? (
              <PanelLeftOpen className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        </div>

        <nav aria-label={t('nav:header.mainNavigation')} className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {pinned.length > 0 && (
            <div role="group" aria-label={t('nav:favorites.title', { defaultValue: 'Pinned pages' })} className="mb-2 space-y-0.5 border-b border-border pb-2" data-testid="pinned-pages">
              {!compact && (
                <p className="flex items-center gap-1.5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Star className="w-3 h-3" aria-hidden /> {t('nav:favorites.title', { defaultValue: 'Pinned pages' })}
                </p>
              )}
              {pinned.map((item, index) => {
                const Icon = item.icon
                const isActive = active?.item.id === item.id
                const name = label(item)
                return (
                  <div key={item.id} className="group flex items-center">
                    <Link
                      to={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      title={compact ? name : undefined}
                      aria-label={compact ? name : undefined}
                      className={`${linkBase} min-w-0 flex-1 ${compact ? 'justify-center' : ''} ${
                        isActive ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                      {!compact && <span className="truncate">{name}</span>}
                    </Link>
                    {!compact && (
                      <span className="flex flex-shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                        <button type="button" disabled={index === 0} onClick={() => favorites.move(item.id, -1)}
                          aria-label={t('nav:favorites.moveUp', { name, defaultValue: 'Move {{name}} up' })} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" disabled={index === pinned.length - 1} onClick={() => favorites.move(item.id, 1)}
                          aria-label={t('nav:favorites.moveDown', { name, defaultValue: 'Move {{name}} down' })} className="p-1 rounded hover:bg-muted disabled:opacity-30">
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => favorites.toggle(item.id)}
                          aria-label={t('nav:favorites.unpin', { name, defaultValue: 'Unpin {{name}}' })} className="p-1 rounded hover:bg-muted">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          {sections.map(renderSection)}
        </nav>

        <div className="border-t border-border p-4 flex-shrink-0">
          <div className={`flex items-center gap-3 ${compact ? 'justify-center' : ''}`}>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={userName} className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <span className="text-sm font-medium text-primary">{userInitials}</span>
              )}
            </div>
            {!compact && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{userName}</p>
                <p className="text-xs text-muted-foreground truncate">{userRole}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
