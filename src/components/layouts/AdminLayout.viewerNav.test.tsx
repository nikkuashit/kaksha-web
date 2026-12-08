import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { AdminLayout } from './AdminLayout'

let readOnly = true

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/admin/students' }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))
vi.mock('../auth/ProtectedRoute', () => ({ ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</> }))
vi.mock('../search/GlobalSearch', () => ({ GlobalSearch: () => <div /> }))
vi.mock('../../lib/branding', () => ({ useBranding: () => ({ schoolName: 'S' }) }))
vi.mock('../notifications', () => ({ NotificationBell: () => null }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../report-tools/ReportQueueIndicator', () => ({ ReportQueueIndicator: () => null }))
vi.mock('./SchoolSwitcher', () => ({ SchoolSwitcher: () => <div /> }))
vi.mock('./GroupSchoolSwitcher', () => ({ GroupSchoolSwitcher: () => <div /> }))
vi.mock('./GroupActingBanner', () => ({ GroupActingBanner: () => <div /> }))
vi.mock('../../lib/orgSlug', () => ({ getActingSchoolSlug: () => 'sunrise-south' }))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { first_name: 'G', last_name: 'A', username: 'g', email: 'g@x.in', role: 'group_admin', organization: null },
    logout: vi.fn(),
    readOnly,
  }),
}))

const hrefs = () => screen.queryAllByRole('link').map((a) => a.getAttribute('href') ?? '')

describe('AdminLayout nav for group viewers', () => {
  it('does not link to behaviour / nurse pages the API blocks for viewers', () => {
    readOnly = true
    render(<AdminLayout><p>x</p></AdminLayout>)
    expect(hrefs().some((h) => h.startsWith('/admin/students'))).toBe(true)
    expect(hrefs().some((h) => h.startsWith('/admin/behaviour'))).toBe(false)
    expect(hrefs().some((h) => h.startsWith('/admin/nurse'))).toBe(false)
  })

  it('owners keep the behaviour and nurse links', () => {
    readOnly = false
    render(<AdminLayout><p>x</p></AdminLayout>)
    expect(hrefs().some((h) => h.startsWith('/admin/behaviour') || h.startsWith('/admin/nurse'))).toBe(true)
  })
})
