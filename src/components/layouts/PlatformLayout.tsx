/**
 * PlatformLayout: the company console shell (/platform) for the Kaksha team. There is no school here: no school
 * switcher. A left menu built from the person's capabilities (see platformNav.ts), school search in the header, and
 * a drawer on small screens.
 */
import { useState, type ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut, Menu, X } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { PlatformRoute } from '../auth/ProtectedRoute'
import { PlatformSearch } from '../platform/PlatformSearch'
import { useAuth } from '../../contexts/AuthContext'
import { PRODUCT_NAME } from '../../lib/branding'
import { can } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { PLATFORM_NAV, PLATFORM_NAV_GROUPS } from './platformNav'

const linkClass = (active: boolean) =>
  `flex items-center rounded-lg px-3 py-2.5 text-sm min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
    active ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`

export function PlatformLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useTranslation(['platform', 'common'])
  const { pathname } = useLocation()
  const { data: me } = usePlatformMe()
  const [menuOpen, setMenuOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)

  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''
  const visible = PLATFORM_NAV.filter((i) => !i.capability || can(me, i.capability))
  const isActive = (to: string) => (to === '/platform' ? pathname === '/platform' || pathname === '/platform/' : pathname.startsWith(to))

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  const menu = (
    <nav aria-label={t('platform:layout.byline')} className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
      {PLATFORM_NAV_GROUPS.map((group) => {
        const items = visible.filter((i) => i.group === group)
        if (items.length === 0) {
          return null
        }
        return (
          <div key={group} className="space-y-1">
            {group !== 'overview' && group !== 'me' && (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(`platform:layout.groups.${group}`)}</p>
            )}
            {items.map((i) => (
              <Link key={i.id} to={i.to} onClick={() => setDrawer(false)} aria-current={isActive(i.to) ? 'page' : undefined} className={linkClass(isActive(i.to))}>
                {t(`platform:layout.nav.${i.id}`)}
              </Link>
            ))}
          </div>
        )
      })}
    </nav>
  )

  return (
    <PlatformRoute>
      <div className="flex min-h-screen bg-background">
        {drawer && <button type="button" tabIndex={-1} aria-label={t('common:close')} className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setDrawer(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-white transition-transform md:static md:translate-x-0 ${drawer ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <div className="min-w-0">
              <p className="text-lg font-bold leading-tight text-primary">{PRODUCT_NAME}</p>
              <p className="text-[11px] leading-tight text-muted-foreground">{t('platform:layout.byline')}</p>
            </div>
            <button type="button" className="rounded-lg p-2 hover:bg-muted md:hidden" aria-label={t('platform:layout.closeMenu')} onClick={() => setDrawer(false)}><X className="h-5 w-5" aria-hidden /></button>
          </div>
          {menu}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-white px-4 md:px-6">
            <button type="button" className="rounded-lg p-2 hover:bg-muted md:hidden" aria-label={t('platform:layout.openMenu')} onClick={() => setDrawer(true)}><Menu className="h-5 w-5" aria-hidden /></button>
            {can(me, 'schools.read_basic') ? <PlatformSearch /> : <span />}
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSwitcher />
              <div className="relative">
                <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="menu"
                  aria-label={t('platform:layout.userMenu')} className="flex min-h-11 items-center gap-2 rounded-lg p-2 hover:bg-muted">
                  <span className="hidden text-sm font-medium sm:block">{name}</span>
                  {me && <span className="hidden rounded bg-primary/10 px-2 py-0.5 text-xs text-primary sm:inline">{t(`platform:role.${me.role}`)}</span>}
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
                </button>
                {menuOpen && (
                  <>
                    <button type="button" tabIndex={-1} aria-label={t('common:close')} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
                    <div role="menu" className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-border bg-white py-1 shadow-lg">
                      {user?.role === 'super_admin' && (
                        <Link role="menuitem" to="/admin" className="flex min-h-11 items-center gap-2 px-4 py-2 text-sm hover:bg-muted">{t('platform:layout.schoolConsole')}</Link>
                      )}
                      <button type="button" role="menuitem" onClick={() => void handleLogout()}
                        className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10">
                        <LogOut className="h-4 w-4" aria-hidden />
                        {t('common:signOut')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>
          <OfflineIndicator />
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </PlatformRoute>
  )
}
