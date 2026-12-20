/**
 * SectionTabs
 * Horizontal sub-navigation for the active section, rendered under the sticky
 * shell header. Shows only when the section has two or more items. Generic:
 * takes any NavSection[] plus a resolver, so other shells can reuse it.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { useFavorites } from '../../../hooks/useFavorites'
import type { ActiveNav, NavSection } from '../navTypes'
import { resolveAdminNav } from './adminNav'

interface SectionTabsProps {
  sections: NavSection[]
  className?: string
  /** Finds the active section and tab for a path. Defaults to the school admin shell's resolver. */
  resolve?: (sections: NavSection[], pathname: string) => ActiveNav | null
  /** i18n namespace of the section and tab labels. Defaults to the school shell's `nav`. */
  ns?: 'nav' | 'platform'
  /** Accessible name of the tab list. Defaults to the school shell's wording. */
  navLabel?: string
  /** Show the "pin to sidebar" star (the school shell has pinned pages). */
  pinning?: boolean
}

export function SectionTabs({ sections, className = '', resolve = resolveAdminNav, ns = 'nav', navLabel, pinning = true }: SectionTabsProps) {
  const { pathname } = useLocation()
  const { t } = useTranslation([ns, 'nav'])
  const favorites = useFavorites()
  const active = resolve(sections, pathname)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLAnchorElement>(null)
  const [fade, setFade] = useState({ left: false, right: false })

  const updateFade = useCallback(() => {
    const el = scrollerRef.current
    if (!el) {
      return
    }
    const left = el.scrollLeft > 1
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
    setFade((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }, [])

  const activeId = active?.item.id
  const visible = !!active && active.section.items.length >= 2

  useLayoutEffect(() => {
    if (visible) {
      activeRef.current?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' })
    }
    updateFade()
  }, [activeId, visible, updateFade])

  useEffect(() => {
    window.addEventListener('resize', updateFade)
    return () => window.removeEventListener('resize', updateFade)
  }, [updateFade])

  if (!active || !visible) {
    return null
  }

  const label = (entry: { label: string; fallback: string }) =>
    t(`${ns}:${entry.label}`, { defaultValue: entry.fallback })

  return (
    <div
      className={`sticky top-16 z-10 h-11 bg-white border-b border-border flex items-stretch px-4 md:px-6 ${className}`}
    >
      <p className="hidden lg:flex items-center pr-4 mr-4 border-r border-border text-sm font-semibold text-foreground whitespace-nowrap">
        {label(active.section)}
      </p>
      <div className="relative flex-1 min-w-0">
        <nav aria-label={navLabel ?? t('nav:header.sectionNavigation', { defaultValue: 'Section' })} className="h-full">
          <div
            ref={scrollerRef}
            onScroll={updateFade}
            className="h-full flex items-stretch gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {active.section.items.map((item) => {
              const isActive = item.id === active.item.id
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  ref={isActive ? activeRef : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 text-sm border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/60 ${
                    isActive
                      ? 'border-primary text-primary font-medium'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" aria-hidden />}
                  {label(item)}
                </Link>
              )
            })}
          </div>
        </nav>
        {fade.left && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-transparent"
          />
        )}
        {fade.right && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-transparent"
          />
        )}
      </div>
      {pinning && (<button
        type="button"
        onClick={() => favorites.toggle(active.item.id)}
        aria-pressed={favorites.isPinned(active.item.id)}
        aria-label={favorites.isPinned(active.item.id)
          ? t('nav:favorites.unpin', { name: label(active.item), defaultValue: 'Unpin {{name}}' })
          : t('nav:favorites.pin', { name: label(active.item), defaultValue: 'Pin {{name}} to the sidebar' })}
        title={favorites.isPinned(active.item.id) ? t('nav:favorites.unpinShort', { defaultValue: 'Unpin' }) : t('nav:favorites.pinShort', { defaultValue: 'Pin to sidebar' })}
        className="ml-2 flex items-center px-2 text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <Star className={`w-4 h-4 ${favorites.isPinned(active.item.id) ? 'fill-amber-400 text-amber-500' : ''}`} aria-hidden />
      </button>)}
    </div>
  )
}
