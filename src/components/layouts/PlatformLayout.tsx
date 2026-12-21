/**
 * PlatformLayout: the company console shell (/platform) for the Kaksha team. There is no school here: no school
 * switcher. A left menu built from the person's capabilities (see platformNav.ts), school search in the header, and
 * a drawer on small screens.
 */
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut, Menu } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { PlatformRoute } from '../auth/ProtectedRoute'
import { PlatformSearch } from '../platform/PlatformSearch'
import { useAuth } from '../../contexts/AuthContext'
import { can } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { buildPlatformSections, resolvePlatformNav } from './platformNav'
import { PlatformSidebar } from './PlatformSidebar'
import { SectionTabs } from './admin/SectionTabs'

export function PlatformLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useTranslation(['platform', 'common'])
  const { data: me } = usePlatformMe()
  const [menuOpen, setMenuOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)

  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''
  const sections = useMemo(() => buildPlatformSections(me), [me])
  const closeDrawer = useCallback(() => setDrawer(false), [])

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  return (
    <PlatformRoute>
      <div className="flex min-h-dvh bg-page">
        <PlatformSidebar sections={sections} mobileOpen={drawer} onCloseMobile={closeDrawer} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-white px-4 md:px-6">
            <button type="button" className="flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-muted md:hidden" aria-label={t('platform:layout.openMenu')} onClick={() => setDrawer(true)}><Menu className="h-5 w-5" aria-hidden /></button>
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
                      <Link role="menuitem" to="/platform/profile" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center gap-2 px-4 py-2 text-sm hover:bg-muted">{t('platform:layout.nav.profile')}</Link>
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
          <SectionTabs sections={sections} resolve={resolvePlatformNav} ns="platform" navLabel={t('platform:layout.sectionNavigation')} pinning={false} />
          <OfflineIndicator />
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </PlatformRoute>
  )
}
