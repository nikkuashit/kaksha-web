/**
 * AdminLayout Component
 * Layout wrapper for admin pages with sidebar, header, and protected route
 */

import { ReactNode, useState, useEffect, useMemo, createContext, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { OfflineIndicator } from '../ui/offline-indicator'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_DISPLAY_NAMES } from '../../config/permissions'
import { Menu, Settings, LogOut, ChevronDown, UserRound, Building2, LifeBuoy } from 'lucide-react'
import { NotificationBell } from '../notifications'
import { SystemBannerStack } from '../report-tools/SystemBannerStack'
import { ReportQueueIndicator } from '../report-tools/ReportQueueIndicator'
import { SchoolSwitcher } from './SchoolSwitcher'
import { GroupSchoolSwitcher } from './GroupSchoolSwitcher'
import { GroupActingBanner } from './GroupActingBanner'
import { LookInBanner } from '../platform/LookInBanner'
import { AcademicYearSwitcher, PastYearBanner } from './AcademicYearSwitcher'
import { SchoolLookInNotice } from '../platform/SchoolLookInNotice'
import { getActingSchoolSlug } from '../../lib/orgSlug'
import { GlobalSearch } from '../search/GlobalSearch'
import { AdminSidebar } from './admin/AdminSidebar'
import { useBranding } from '../../lib/branding'
import { SectionTabs } from './admin/SectionTabs'
import { buildAdminSections } from './admin/adminNav'
import { isAdminPathAllowed, isSpecialistRole, sectionsForRole, SPECIALIST_LANDING } from './admin/adminRoleNav'
import { Link, useLocation } from '@tanstack/react-router'
import { LayoutPageHeader, type LayoutHeaderProps } from './LayoutPageHeader'
import { ADMIN_PAGE_WIDTH_CLASS, type AdminPageWidth } from './adminPageWidth'
import { FavoritesProvider } from '../../hooks/FavoritesProvider'
import { PHONE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'

interface AdminLayoutProps extends LayoutHeaderProps {
  children: ReactNode
  width?: AdminPageWidth
}

const COLLAPSED_KEY = 'admin_sidebar_collapsed'

/**
 * The real shell is mounted once by the `/admin` layout route (routes/admin.tsx)
 * so the sidebar, header and session check persist while navigating between
 * admin pages. Pages still wrap themselves in <AdminLayout>; when they are
 * already inside the shell that wrapper just renders its children.
 */
const AdminShellContext = createContext(false)

export function AdminLayout({ children, title, description, actions, width = 'default' }: AdminLayoutProps) {
  const insideShell = useContext(AdminShellContext)
  // One container for every admin page: same width, centred, same vertical rhythm (pages must not add their own).
  const content = (
    <div data-admin-page={width} className={`mx-auto w-full space-y-6 ${ADMIN_PAGE_WIDTH_CLASS[width]}`.trim()}>
      <LayoutPageHeader title={title} description={description} actions={actions} />
      {children}
    </div>
  )
  if (insideShell) {
    return <>{content}</>
  }
  return (
    <AdminShellContext.Provider value>
      <FavoritesProvider>
        <AdminShell>{content}</AdminShell>
      </FavoritesProvider>
    </AdminShellContext.Provider>
  )
}

function AdminShell({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem(COLLAPSED_KEY) === 'true'
  )
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const { user, logout, readOnly } = useAuth()
  const { schoolName, logoUrl } = useBranding()
  const { t } = useTranslation(['nav', 'common'])

  useEffect(() => {
    localStorage.setItem(COLLAPSED_KEY, String(isCollapsed))
  }, [isCollapsed])

  const sections = useMemo(
    () => sectionsForRole(buildAdminSections(user?.role === 'super_admin'), user?.role, !!readOnly),
    [user?.role, readOnly]
  )
  const { pathname } = useLocation()
  const isPhone = useMediaQuery(PHONE_QUERY)
  const isGroupAdmin = user?.role === 'group_admin'
  const specialist = isSpecialistRole(user?.role) ? user.role : null
  const blocked = !isAdminPathAllowed(user?.role, pathname)

  // A group admin with no school picked has nothing to show here: send them to the group overview.
  const needsSchool = isGroupAdmin && !getActingSchoolSlug()
  useEffect(() => {
    if (needsSchool) {
      window.location.replace('/group')
    }
  }, [needsSchool])

  // The school / year pickers and the language and report-queue controls: in the header on a computer,
  // in a row under it on a phone.
  const contextControls = (
    <>
      {user?.role === 'super_admin' && <SchoolSwitcher />}
      {isGroupAdmin && <GroupSchoolSwitcher />}
      <AcademicYearSwitcher />
    </>
  )
  const toolControls = (
    <>
      <LanguageSwitcher />
      {(user?.role === 'school_admin' || user?.role === 'super_admin' || user?.role === 'group_admin' || user?.role === 'school_staff') && <ReportQueueIndicator />}
    </>
  )

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  // Get user display info
  const userName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : t('nav:header.loadingUser')
  const userEmail = user?.email || ''
  const userRole = user?.role
    ? t(`nav:roles.${user.role}`, { defaultValue: ROLE_DISPLAY_NAMES[user.role] })
    : t('nav:roles.school_admin')
  const userInitials = user
    ? `${user.first_name?.[0] || ''}${user.last_name?.[0] || user.username[0]}`
    : 'A'

  return (
    <ProtectedRoute requiredRoles={['super_admin', 'group_admin', 'school_admin', 'counsellor', 'clerk', 'accountant', 'nurse']}>
      <div className="min-h-dvh bg-page flex">
        <AdminSidebar
          sections={sections}
          collapsed={isCollapsed}
          onToggleCollapsed={() => setIsCollapsed((c) => !c)}
          mobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
          userName={userName}
          userRole={userRole}
          userInitials={userInitials}
          avatarUrl={user?.avatar || undefined}
          orgName={isGroupAdmin ? schoolName : (user?.organization?.name ?? schoolName)}
          logoUrl={logoUrl}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="sticky top-0 z-20 h-16 bg-white border-b border-border flex items-center justify-between px-4 md:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileOpen(true)}
                aria-label={t('nav:header.openMenu')}
                aria-expanded={isMobileOpen}
                className="md:hidden flex min-h-11 min-w-11 items-center justify-center hover:bg-muted rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <Menu className="w-5 h-5" />
              </button>
              {!isPhone && contextControls}
            </div>

            <GlobalSearch className="flex-1 max-w-md mx-2 min-w-0" />

            <div className="flex items-center gap-1 sm:gap-3">
              {!isPhone && toolControls}
              <NotificationBell />

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="menu"
                  aria-label={t('nav:header.userMenu')}
                  className="flex min-h-11 min-w-11 items-center justify-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-foreground">{userName}</p>
                    <p className="text-xs text-muted-foreground">{userEmail}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                {isUserMenuOpen && (
                  <>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={t('common:close')}
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setIsUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-border z-20 py-1">
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-medium text-foreground">{userName}</p>
                        <p className="text-xs text-muted-foreground">{userEmail}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded">
                          {userRole}
                        </span>
                      </div>
                      <div className="py-1">
                        <Link
                          to="/admin/profile"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <UserRound className="w-4 h-4" />
                          {t('nav:header.profile')}
                        </Link>
                        <Link
                          to="/admin/support"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <LifeBuoy className="w-4 h-4" />
                          {t('nav:header.contactSupport')}
                        </Link>
                        {user?.role === 'super_admin' && (
                          <Link
                            to="/platform"
                            className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                          >
                            <Building2 className="w-4 h-4" />
                            {t('nav:header.companyConsole')}
                          </Link>
                        )}
                        <Link
                          to="/admin/settings"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <Settings className="w-4 h-4" />
                          {t('nav:header.settings')}
                        </Link>
                      </div>
                      <div className="border-t border-border py-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          {t('common:signOut')}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* On a phone the header only has room for the menu, search, bell and user; the school, year, language and
              report queue controls sit in their own row under it (same controls, rendered once). */}
          {isPhone && (
            <div data-testid="header-context-row" className="flex flex-wrap items-center gap-2 border-b border-border bg-white px-4 py-2">
              {contextControls}
              {toolControls}
            </div>
          )}

          <LookInBanner />
          {user?.role === 'school_admin' && <SchoolLookInNotice />}
          <GroupActingBanner />
          <PastYearBanner />

          <SectionTabs sections={sections} />

          <SystemBannerStack />
          <OfflineIndicator />

          {/* Content Area */}
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            {needsSchool ? null : blocked && specialist ? (
              <div role="alert" className="max-w-md mx-auto mt-12 text-center space-y-3">
                <h1 className="text-xl font-semibold">{t('nav:roleAccess.title')}</h1>
                <p className="text-muted-foreground">{t('nav:roleAccess.body')}</p>
                <a href={SPECIALIST_LANDING[specialist]} className="inline-block text-primary underline">
                  {t('nav:roleAccess.back')}
                </a>
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
