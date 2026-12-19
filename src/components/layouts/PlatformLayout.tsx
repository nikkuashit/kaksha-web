/**
 * PlatformLayout: the company console shell (/platform) for the Kaksha team. There is no school here: no school
 * sidebar, no school switcher. The menu is built from the person's capabilities, so each team sees only its own tools.
 */
import { useState, type ReactNode } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { PlatformRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../../contexts/AuthContext'
import { PRODUCT_NAME } from '../../lib/branding'
import { can } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'

const linkClass = (active: boolean) =>
  `px-3 py-2 rounded-lg text-sm min-h-11 inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
    active ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`

export function PlatformLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useTranslation(['platform', 'common'])
  const { pathname } = useLocation()
  const { data: me } = usePlatformMe()
  const [menuOpen, setMenuOpen] = useState(false)

  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''
  const items = [
    { to: '/platform', label: t('platform:layout.nav.home'), show: true },
    { to: '/platform/team', label: t('platform:layout.nav.team'), show: can(me, 'team.read') },
    { to: '/platform/audit', label: t('platform:layout.nav.audit'), show: can(me, 'audit.read') },
    { to: '/platform/settings', label: t('platform:layout.nav.settings'), show: can(me, 'settings.manage') },
    { to: '/platform/pricing', label: t('platform:layout.nav.pricing'), show: can(me, 'pricing.manage') },
    { to: '/platform/message-templates', label: t('platform:layout.nav.templates'), show: can(me, 'templates.manage') },
    { to: '/platform/profile', label: t('platform:layout.nav.profile'), show: true },
  ].filter((i) => i.show)

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  return (
    <PlatformRoute>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-20 bg-white border-b border-border">
          <div className="h-16 flex items-center justify-between px-4 md:px-6">
            <div className="min-w-0">
              <p className="text-lg font-bold text-primary leading-tight">{PRODUCT_NAME}</p>
              <p className="text-[11px] text-muted-foreground leading-tight">{t('platform:layout.byline')}</p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSwitcher />
              <div className="relative">
                <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="menu"
                  aria-label={t('platform:layout.userMenu')} className="flex items-center gap-2 p-2 hover:bg-muted rounded-lg min-h-11">
                  <span className="text-sm font-medium hidden sm:block">{name}</span>
                  {me && <span className="hidden sm:inline rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">{t(`platform:role.${me.role}`)}</span>}
                  <ChevronDown className="w-4 h-4 text-muted-foreground" aria-hidden />
                </button>
                {menuOpen && (
                  <>
                    <button type="button" tabIndex={-1} aria-label={t('common:close')} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
                    <div role="menu" className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-border z-20 py-1">
                      {user?.role === 'super_admin' && (
                        <a role="menuitem" href="/admin" className="flex items-center gap-2 px-4 py-2 min-h-11 text-sm hover:bg-muted">
                          {t('platform:layout.schoolConsole')}
                        </a>
                      )}
                      <button type="button" role="menuitem" onClick={() => void handleLogout()}
                        className="w-full flex items-center gap-2 px-4 py-2 min-h-11 text-sm text-destructive hover:bg-destructive/10">
                        <LogOut className="w-4 h-4" aria-hidden />
                        {t('common:signOut')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          <nav aria-label={t('platform:layout.byline')} className="flex gap-1 px-4 md:px-6 pb-2 overflow-x-auto">
            {items.map((i) => (
              <Link key={i.to} to={i.to} aria-current={pathname === i.to ? 'page' : undefined} className={linkClass(pathname === i.to)}>
                {i.label}
              </Link>
            ))}
          </nav>
        </header>
        <OfflineIndicator />
        <main className="max-w-6xl mx-auto p-4 md:p-6">{children}</main>
      </div>
    </PlatformRoute>
  )
}
