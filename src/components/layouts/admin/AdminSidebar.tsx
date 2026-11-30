/**
 * AdminSidebar
 * Collapsible, searchable admin navigation. Also renders as an off-canvas
 * drawer below the md breakpoint.
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import {
  isNavGroup,
  isNavHrefActive,
  type AdminNavEntry,
  type AdminNavGroup,
  type AdminNavItem,
} from './adminNav'

const EXPANDED_KEY = 'admin_sidebar_expanded'

function loadExpanded(): Set<string> {
  try {
    const raw = localStorage.getItem(EXPANDED_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

interface AdminSidebarProps {
  navigation: AdminNavEntry[]
  collapsed: boolean
  onToggleCollapsed: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  userName: string
  userRole: string
  userInitials: string
  avatarUrl?: string
}

const linkBase =
  'flex items-center gap-3 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

export function AdminSidebar({
  navigation,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  userName,
  userRole,
  userInitials,
  avatarUrl,
}: AdminSidebarProps) {
  const { pathname } = useLocation()
  const { t } = useTranslation(['nav', 'common'])
  // Labels come from the nav namespace; the English label in adminNav.ts is the fallback.
  const label = (entry: { id: string; label: string }) =>
    t(`nav:admin.${entry.id}`, { defaultValue: entry.label })
  const [expanded, setExpanded] = useState<Set<string>>(loadExpanded)
  const [query, setQuery] = useState('')

  // On the mobile drawer the labels are always shown, even if desktop is collapsed.
  const compact = collapsed && !mobileOpen

  const groupIsActive = (group: AdminNavGroup) =>
    group.items.some((item) => isNavHrefActive(pathname, item.href))

  // Only ever ADD the active group so groups the user opened stay open.
  useEffect(() => {
    setExpanded((prev) => {
      const next = new Set(prev)
      navigation.forEach((entry) => {
        if (isNavGroup(entry) && groupIsActive(entry)) {
          next.add(entry.id)
        }
      })
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    localStorage.setItem(EXPANDED_KEY, JSON.stringify([...expanded]))
  }, [expanded])

  // Close the drawer after navigating on mobile.
  useEffect(() => {
    onCloseMobile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const toggleGroup = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const searchResults = useMemo<AdminNavItem[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      return []
    }
    const flat: AdminNavItem[] = []
    navigation.forEach((entry) => {
      if (isNavGroup(entry)) {
        entry.items.forEach((item) => {
          if (
            item.label.toLowerCase().includes(q) ||
            entry.label.toLowerCase().includes(q)
          ) {
            flat.push(item)
          }
        })
      } else if (entry.label.toLowerCase().includes(q)) {
        flat.push(entry)
      }
    })
    return flat
  }, [query, navigation])

  const renderItem = (item: AdminNavItem, nested: boolean) => {
    const Icon = item.icon
    const active = isNavHrefActive(pathname, item.href)
    return (
      <Link
        key={item.id}
        to={item.href}
        aria-current={active ? 'page' : undefined}
        title={compact ? label(item) : undefined}
        aria-label={compact ? label(item) : undefined}
        className={`${linkBase} ${nested ? 'px-3 py-1.5' : 'px-3 py-2.5'} ${
          compact ? 'justify-center' : ''
        } ${
          active
            ? 'bg-primary text-primary-foreground font-medium shadow-sm'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        <Icon className={nested ? 'w-4 h-4 flex-shrink-0' : 'w-5 h-5 flex-shrink-0'} />
        {!compact && <span className="truncate">{label(item)}</span>}
      </Link>
    )
  }

  const renderGroup = (group: AdminNavGroup) => {
    const Icon = group.icon
    const isOpen = expanded.has(group.id)
    const active = groupIsActive(group)
    const panelId = `admin-nav-${group.id}`

    if (compact) {
      // Icon-only rail: clicking a group opens the sidebar on that group.
      return (
        <button
          key={group.id}
          type="button"
          title={label(group)}
          aria-label={label(group)}
          onClick={() => {
            setExpanded((prev) => new Set(prev).add(group.id))
            onToggleCollapsed()
          }}
          className={`${linkBase} w-full justify-center px-3 py-2.5 ${
            active
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
        </button>
      )
    }

    return (
      <div key={group.id}>
        <button
          type="button"
          onClick={() => toggleGroup(group.id)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className={`${linkBase} w-full px-3 py-2.5 ${
            active
              ? 'text-primary font-semibold'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1 text-left font-medium">{label(group)}</span>
          {active && !isOpen && <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden />}
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
          />
        </button>
        <div
          id={panelId}
          hidden={!isOpen}
          className="ml-5 mt-1 mb-1 space-y-0.5 border-l border-border pl-3"
        >
          {group.items.map((item) => renderItem(item, true))}
        </div>
      </div>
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
            <div
              className="w-9 h-9 bg-primary rounded-lg text-primary-foreground flex items-center justify-center text-sm font-bold"
              aria-hidden
            >
              S
            </div>
          ) : (
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-primary leading-tight truncate">
                School CMS
              </h1>
              <p className="text-[11px] text-muted-foreground leading-tight">{t('nav:portal.admin')}</p>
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

        {!compact && (
          <div className="px-3 pt-3 flex-shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('nav:header.findPage')}
                aria-label={t('nav:header.findPage')}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-muted/40 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              />
            </div>
          </div>
        )}

        <nav aria-label={t('nav:header.mainNavigation')} className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {query.trim() ? (
            searchResults.length ? (
              searchResults.map((item) => renderItem(item, false))
            ) : (
              <p className="px-3 py-2 text-sm text-muted-foreground">{t('nav:header.noPageMatch', { query })}</p>
            )
          ) : (
            navigation.map((entry) =>
              isNavGroup(entry) ? renderGroup(entry) : renderItem(entry, false)
            )
          )}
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
