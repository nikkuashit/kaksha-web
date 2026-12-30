/**
 * PortalShell
 * Shared shell for the parent, staff and student portals:
 *  - desktop sidebar (md and up)
 *  - bottom tab bar with the 4 key destinations + "More" (below md)
 *  - slide-in drawer with every destination (opened by "More" / header menu button)
 *  - header with language switcher, notifications and user menu
 *  - offline indicator
 */

import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Bell, ChevronDown, Home, LogOut, Menu, MoreHorizontal, User, X, type LucideIcon } from 'lucide-react'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../../contexts/AuthContext'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { GlobalSearch } from '../search/GlobalSearch'
import { SystemBannerStack } from '../report-tools/SystemBannerStack'
import { SectionTabs } from './admin/SectionTabs'
import { resolveActiveNav, type NavSection } from './navTypes'
import type { UserRole } from '../../types/auth.types'
import { useBranding } from '../../lib/branding'
import { SchoolLogo } from '../branding/SchoolLogo'
import { CoverImage } from '../branding/CoverImage'
import { dynamicKey } from '../../lib/dynamicKey'

export interface PortalNavItem {
  id: string
  /** i18n key in the "nav" namespace, e.g. "parent.children" */
  labelKey: string
  icon: LucideIcon
  href: string
  /** Optional shorter label key for the bottom tab bar. */
  tabLabelKey?: string
  /** Optional live badge (e.g. a pending count) shown after the label in the sidebar / drawer. */
  badge?: ReactNode
}

/**
 * A group of pages shown as ONE entry in the sidebar; its pages become tabs under the header (the same
 * "section + tabs" navigation as the school admin shell). `itemIds` are ids from `menuItems`.
 */
export interface PortalSection {
  id: string
  icon: LucideIcon
  itemIds: string[]
}

export type PortalAccent = 'blue' | 'emerald'

interface PortalAccentClasses {
  title: string
  swatch: string
  /** Text colour on `swatch` (the school logo's letter fallback). */
  onSwatch: string
  active: string
  activeText: string
  hoverText: string
  avatarBg: string
  avatarText: string
  badge: string
}

// Tailwind needs literal class names, so the accent variants are spelled out.
const ACCENTS: Record<
  PortalAccent,
  PortalAccentClasses
> = {
  blue: {
    title: 'text-blue-600',
    swatch: 'bg-blue-600',
    onSwatch: 'text-white',
    active: 'bg-blue-600 text-white',
    activeText: 'text-blue-600',
    hoverText: 'hover:text-blue-600',
    avatarBg: 'bg-blue-100',
    avatarText: 'text-blue-600',
    badge: 'bg-blue-100 text-blue-700',
  },
  emerald: {
    title: 'text-emerald-600',
    swatch: 'bg-emerald-600',
    onSwatch: 'text-white',
    active: 'bg-emerald-600 text-white',
    activeText: 'text-emerald-600',
    hoverText: 'hover:text-emerald-600',
    avatarBg: 'bg-emerald-100',
    avatarText: 'text-emerald-600',
    badge: 'bg-emerald-100 text-emerald-700',
  },
}

/** Used instead of the blue / emerald accents when the school has chosen a theme colour. */
const THEMED_ACCENT: PortalAccentClasses = {
  title: 'text-primary',
  swatch: 'bg-primary',
  onSwatch: 'text-primary-foreground',
  active: 'bg-primary text-primary-foreground',
  activeText: 'text-primary',
  hoverText: 'hover:text-primary',
  avatarBg: 'bg-primary/10',
  avatarText: 'text-primary',
  badge: 'bg-primary/10 text-primary',
}

interface PortalShellProps {
  children: ReactNode
  portal: 'parent' | 'staff' | 'student'
  requiredRoles: UserRole[]
  accent: PortalAccent
  /** Root path of the portal ("/parent"); only matches exactly. */
  rootHref: string
  menuItems: PortalNavItem[]
  /** Optional grouping of `menuItems`: sidebar shows the sections, the header shows the active section's tabs. */
  sections?: PortalSection[]
  /** ids of the items shown in the bottom tab bar (4 of them). */
  bottomIds: string[]
  profileHref?: string
  /** Optional extra user-menu link to the portal's notification preferences. */
  notificationPrefsHref?: string
  notifications: ReactNode
}

function PortalShellFrame({
  children,
  portal,
  requiredRoles,
  accent,
  rootHref,
  menuItems,
  sections,
  bottomIds,
  profileHref,
  notificationPrefsHref,
  notifications,
}: PortalShellProps) {
  const { t } = useTranslation(['nav', 'common'])
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()
  const { schoolName, logoUrl, coverUrl, themeColor } = useBranding()
  const a = themeColor ? THEMED_ACCENT : ACCENTS[accent]
  const showCover = portal !== 'staff' && !!coverUrl

  const isActive = (href: string) => {
    if (href === rootHref) {
      return location.pathname === rootHref || location.pathname === `${rootHref}/`
    }
    return location.pathname.startsWith(href)
  }

  // Close drawer after navigating and on Escape.
  useEffect(() => {
    setIsDrawerOpen(false)
    setIsUserMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!isDrawerOpen && !isUserMenuOpen) {return}
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false)
        setIsUserMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isDrawerOpen, isUserMenuOpen])

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  const userName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : t('nav:header.loadingUser')
  const userEmail = user?.email || ''
  const userRole = t(dynamicKey(`nav:roles.${user?.role ?? portal}`))
  const userInitials = user
    ? `${user.first_name?.[0] || ''}${user.last_name?.[0] || user.username[0]}`
    : portal[0]?.toUpperCase()

  // Sections for the sidebar and the tabs under the header (only when the portal defines them)
  const navSections: NavSection[] = useMemo(() => {
    if (!sections) {return []}
    return sections.flatMap((section) => {
      const items = section.itemIds
        .map((id) => menuItems.find((item) => item.id === id))
        .filter((item): item is PortalNavItem => Boolean(item))
        .map((item) => ({ id: item.id, label: item.labelKey, fallback: item.id, href: item.href, icon: item.icon }))
      return items.length === 0
        ? []
        : [{ id: section.id, label: `portalSections.${portal}.${section.id}`, fallback: section.id, icon: section.icon, href: items[0].href, items }]
    })
  }, [sections, menuItems, portal])
  const resolveNav = useMemo(
    () => (secs: NavSection[], pathname: string) => resolveActiveNav(secs, pathname, rootHref),
    [rootHref]
  )
  const activeSectionId = resolveNav(navSections, location.pathname)?.section.id

  const bottomItems = bottomIds
    .map((id) => menuItems.find((item) => item.id === id))
    .filter((item): item is PortalNavItem => Boolean(item))

  const renderNavLink = (item: PortalNavItem, showLabel: boolean) => {
    const Icon = item.icon
    const active = isActive(item.href)
    const label = t(dynamicKey(`nav:${item.labelKey}`))
    return (
      <Link
        key={item.id}
        to={item.href}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-lg transition-colors ${
          active ? a.active : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
        title={!showLabel ? label : undefined}
        aria-label={!showLabel ? label : undefined}
      >
        <Icon className="w-5 h-5 flex-shrink-0" aria-hidden />
        {showLabel && <span className="font-medium">{label}</span>}
        {showLabel && item.badge}
      </Link>
    )
  }

  const renderSectionLink = (section: NavSection, showLabel: boolean) => {
    const Icon = section.icon
    const active = section.id === activeSectionId
    const label = t(dynamicKey(`nav:${section.label}`), { defaultValue: section.fallback })
    // a live count on any page of the section (e.g. pending leave requests) shows on the section link
    const badge = section.items.map((entry) => menuItems.find((m) => m.id === entry.id)?.badge).find(Boolean)
    return (
      <Link
        key={section.id}
        to={section.href}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-lg transition-colors ${
          active ? a.active : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
        title={!showLabel ? label : undefined}
        aria-label={!showLabel ? label : undefined}
      >
        <Icon className="w-5 h-5 flex-shrink-0" aria-hidden />
        {showLabel && <span className="font-medium">{label}</span>}
        {showLabel && badge}
      </Link>
    )
  }

  const sidebarLinks = (showLabel: boolean) =>
    navSections.length > 0
      ? navSections.map((section) => renderSectionLink(section, showLabel))
      : menuItems.map((item) => renderNavLink(item, showLabel))

  // School logo (or its initial) next to the portal title and the school name; fixed size so nothing shifts.
  const brandBlock = (
    <div className="min-w-0 flex items-center gap-3">
      <SchoolLogo url={logoUrl} name={schoolName} size={36} fallbackClassName={`${a.swatch} ${a.onSwatch} rounded-lg`} decorative eager />
      <div className="min-w-0">
        <h1 className={`text-lg font-bold leading-tight truncate ${a.title}`}>{t(`nav:portal.${portal}`)}</h1>
        <p className="text-[11px] text-muted-foreground leading-tight truncate">{schoolName}</p>
      </div>
    </div>
  )

  const userBlock = (showText: boolean) => (
    <div className="flex items-center gap-3">
      <div className={`w-10 h-10 rounded-full ${a.avatarBg} flex items-center justify-center flex-shrink-0`}>
        {user?.avatar ? (
          <img src={user.avatar} alt={userName} className="w-10 h-10 rounded-full object-cover" />
        ) : (
          <span className={`text-sm font-medium ${a.avatarText}`}>{userInitials}</span>
        )}
      </div>
      {showText && (
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{userName}</p>
          <p className="text-xs text-muted-foreground truncate">{userRole}</p>
        </div>
      )}
    </div>
  )

  return (
    <ProtectedRoute requiredRoles={requiredRoles}>
      <div className="min-h-dvh bg-page flex" data-portal={portal}>
        {/* Desktop sidebar */}
        <aside
          className={`hidden md:flex ${
            isSidebarOpen ? 'w-64' : 'w-20'
          } bg-white border-r border-border transition-all duration-300 flex-col`}
        >
          <div className="h-16 flex items-center justify-between px-4 border-b border-border">
            {isSidebarOpen ? (
              brandBlock
            ) : (
              <SchoolLogo url={logoUrl} name={schoolName} size={32} fallbackClassName={`${a.swatch} ${a.onSwatch} rounded-lg`} eager />
            )}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              aria-label={isSidebarOpen ? t('nav:header.collapseSidebar') : t('nav:header.expandSidebar')}
              className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" aria-hidden />
            </button>
          </div>
          <nav aria-label={t('nav:header.mainNavigation')} className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {sidebarLinks(isSidebarOpen)}
          </nav>
          <div className="border-t border-border p-4">{userBlock(isSidebarOpen)}</div>
        </aside>

        {/* Mobile drawer: every destination, flat (the sections and tabs are for the desktop sidebar and the header) */}
        {isDrawerOpen && (
          <>
            <button
              type="button"
              tabIndex={-1}
              aria-label={t('nav:header.closeMenu')}
              className="fixed inset-0 z-40 bg-black/40 md:hidden cursor-default"
              onClick={() => setIsDrawerOpen(false)}
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={t('nav:header.mainNavigation')}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-border flex flex-col md:hidden"
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-border flex-shrink-0">
                {brandBlock}
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label={t('nav:header.closeMenu')}
                  className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden />
                </button>
              </div>
              <nav aria-label={t('nav:header.mainNavigation')} className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {menuItems.map((item) => renderNavLink(item, true))}
              </nav>
              <div className="border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {userBlock(true)}
              </div>
            </aside>
          </>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-20 h-16 bg-white border-b border-border flex items-center justify-between px-4 md:px-6 gap-2">
            {showCover && (
              <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden data-testid="portal-cover">
                <CoverImage url={coverUrl} className="opacity-30" />
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/60" />
              </div>
            )}
            <div className="flex items-center gap-2 md:gap-4 min-w-0">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                aria-label={t('nav:header.openMenu')}
                aria-expanded={isDrawerOpen}
                className="md:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
              >
                <Menu className="w-5 h-5" aria-hidden />
              </button>
              <a
                href="/"
                aria-label={t('nav:header.backToWebsite')}
                className={`flex items-center gap-2 min-h-[44px] text-sm text-muted-foreground ${a.hoverText} transition-colors`}
              >
                <Home className="w-4 h-4" aria-hidden />
                <span className="hidden sm:inline">{t('nav:header.backToWebsite')}</span>
              </a>
            </div>

            {portal !== 'student' && <GlobalSearch className="flex-1 max-w-md mx-1 min-w-0" />}

            <div className="flex items-center gap-1 sm:gap-3">
              <LanguageSwitcher />
              {notifications}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="menu"
                  aria-label={t('nav:header.userMenu')}
                  className="flex items-center gap-2 p-2 min-h-[44px] hover:bg-muted rounded-lg transition-colors"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-foreground">{userName}</p>
                    <p className="text-xs text-muted-foreground">{userEmail}</p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-muted-foreground transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden
                  />
                </button>

                {isUserMenuOpen && (
                  <>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={t('common:close')}
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setIsUserMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-border z-20 py-1"
                    >
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-medium text-foreground">{userName}</p>
                        <p className="text-xs text-muted-foreground break-all">{userEmail}</p>
                        <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium ${a.badge} rounded`}>
                          {userRole}
                        </span>
                      </div>
                      {profileHref && (
                        <div className="py-1">
                          <Link
                            to={profileHref}
                            role="menuitem"
                            className="flex items-center gap-2 px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
                          >
                            <User className="w-4 h-4" aria-hidden />
                            {t('nav:header.profile')}
                          </Link>
                        </div>
                      )}
                      {notificationPrefsHref && (
                        <div className="py-1">
                          <Link
                            to={notificationPrefsHref}
                            role="menuitem"
                            className="flex items-center gap-2 px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
                          >
                            <Bell className="w-4 h-4" aria-hidden />
                            {t('nav:header.notificationPreferences')}
                          </Link>
                        </div>
                      )}
                      <div className="border-t border-border py-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-3 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <LogOut className="w-4 h-4" aria-hidden />
                          {t('common:signOut')}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {navSections.length > 0 && (
            <SectionTabs sections={navSections} resolve={resolveNav} ns="nav" pinning={false} navLabel={t('nav:header.sectionNavigation')} />
          )}

          <SystemBannerStack />
          <OfflineIndicator />

          <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-6">
            {children}
          </main>
        </div>

        {/* Bottom tab bar (below md) */}
        <nav
          aria-label={t('nav:header.quickNavigation')}
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-border pb-[env(safe-area-inset-bottom)]"
        >
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${bottomItems.length + 1}, minmax(0, 1fr))` }}>
            {bottomItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] min-w-[44px] px-1 text-[11px] leading-tight font-medium transition-colors ${
                      active ? a.activeText : 'text-muted-foreground'
                    }`}
                  >
                    <Icon className="w-6 h-6" aria-hidden />
                    <span className="truncate max-w-full">{t(dynamicKey(`nav:${item.tabLabelKey ?? item.labelKey}`))}</span>
                  </Link>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                aria-expanded={isDrawerOpen}
                className="w-full flex flex-col items-center justify-center gap-0.5 min-h-[56px] min-w-[44px] px-1 text-[11px] leading-tight font-medium text-muted-foreground"
              >
                <MoreHorizontal className="w-6 h-6" aria-hidden />
                <span>{t('common:more')}</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </ProtectedRoute>
  )
}

/**
 * The real shell is mounted once by the portal's layout route (routes/parent.tsx, staff.tsx, student.tsx) so the
 * sidebar, top bar and session check persist while moving between pages. Pages still wrap themselves in
 * <ParentLayout>/<StaffLayout>/<StudentLayout>; when already inside the shell that wrapper just renders its children.
 */
const InsidePortalShell = createContext(false)

export function PortalShell(props: PortalShellProps) {
  const inside = useContext(InsidePortalShell)
  if (inside) {
    return <>{props.children}</>
  }
  return (
    <InsidePortalShell.Provider value>
      <PortalShellFrame {...props} />
    </InsidePortalShell.Provider>
  )
}
