import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { AdminLayout } from './AdminLayout'

let role = 'group_admin'
let acting: string | null = 'sunrise-south'
const replace = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/admin/students' }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))
vi.mock('../auth/ProtectedRoute', () => ({ ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</> }))
vi.mock('../search/GlobalSearch', () => ({ GlobalSearch: () => <div /> }))
vi.mock('../../lib/branding', () => ({ useBranding: () => ({ schoolName: 'Sunrise South' }) }))
vi.mock('../notifications', () => ({ NotificationBell: () => <button aria-label="Notifications" /> }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../report-tools/ReportQueueIndicator', () => ({ ReportQueueIndicator: () => null }))
vi.mock('./SchoolSwitcher', () => ({ SchoolSwitcher: () => <div data-testid="super-switcher" /> }))
vi.mock('./GroupSchoolSwitcher', () => ({ GroupSchoolSwitcher: () => <div data-testid="group-switcher" /> }))
vi.mock('./GroupActingBanner', () => ({ GroupActingBanner: () => <div data-testid="group-banner" /> }))
vi.mock('../../lib/orgSlug', () => ({ getActingSchoolSlug: () => acting }))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { first_name: 'G', last_name: 'Admin', username: 'g', email: 'g@x.in', role, organization: null }, logout: vi.fn() }),
}))

beforeEach(() => {
  role = 'group_admin'
  acting = 'sunrise-south'
  replace.mockReset()
  Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, replace } })
})

describe('AdminLayout for group_admin', () => {
  it('shows the group switcher and acting banner, titles the sidebar with the school, and no platform pages', () => {
    render(<AdminLayout><p>page</p></AdminLayout>)
    expect(screen.getByTestId('group-switcher')).toBeTruthy()
    expect(screen.getByTestId('group-banner')).toBeTruthy()
    expect(screen.queryByTestId('super-switcher')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Sunrise South' })).toBeTruthy()
    const side = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(side).getByRole('link', { name: 'Students' })).toBeTruthy()
    expect(screen.getByText('page')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('sends a group admin with no school selected back to /group and renders no page body', () => {
    acting = null
    render(<AdminLayout><p>page</p></AdminLayout>)
    expect(replace).toHaveBeenCalledWith('/group')
    expect(screen.queryByText('page')).toBeNull()
  })

  it('does not show the group switcher to a school admin', () => {
    role = 'school_admin'
    render(<AdminLayout><p>page</p></AdminLayout>)
    expect(screen.queryByTestId('group-switcher')).toBeNull()
  })
})
