/**
 * GroupLayout: slim shell for the school-group overview (/group). Group
 * admins have no school of their own, so there is no school sidebar here.
 */
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { GroupRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../../contexts/AuthContext'
import { PRODUCT_NAME } from '../../lib/branding'

export function GroupLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useTranslation(['groups', 'common'])
  const [menuOpen, setMenuOpen] = useState(false)

  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  return (
    <GroupRoute>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-border flex items-center justify-between px-4 md:px-6">
          <div className="min-w-0">
            <p className="text-lg font-bold text-primary leading-tight">{PRODUCT_NAME}</p>
            <p className="text-[11px] text-muted-foreground leading-tight">{t('groups:layout.byline')}</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label={t('groups:layout.userMenu')}
                className="flex items-center gap-2 p-2 hover:bg-muted rounded-lg min-h-11"
              >
                <span className="text-sm font-medium hidden sm:block">{name}</span>
                <ChevronDown className="w-4 h-4 text-muted-foreground" aria-hidden />
              </button>
              {menuOpen && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={t('common:close')}
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div role="menu" className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-border z-20 py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2 px-4 py-2 min-h-11 text-sm text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="w-4 h-4" aria-hidden />
                      {t('common:signOut')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <OfflineIndicator />
        <main className="max-w-7xl mx-auto p-4 md:p-6">{children}</main>
      </div>
    </GroupRoute>
  )
}
