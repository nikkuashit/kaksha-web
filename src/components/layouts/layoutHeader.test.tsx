import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { AdminLayout } from './AdminLayout'
import { StudentLayout } from './StudentLayout'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/admin/library' }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))
vi.mock('../auth/ProtectedRoute', () => ({ ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</> }))
vi.mock('../search/GlobalSearch', () => ({ GlobalSearch: () => null }))
vi.mock('../../lib/branding', () => ({ useBranding: () => ({ schoolName: 'Test School' }) }))
vi.mock('../notifications', () => ({ NotificationBell: () => null }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../report-tools/ReportQueueIndicator', () => ({ ReportQueueIndicator: () => null }))
vi.mock('./SchoolSwitcher', () => ({ SchoolSwitcher: () => <div /> }))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { first_name: 'A', last_name: 'B', username: 'ab', email: 'a@x.in', role: 'school_admin' },
    logout: vi.fn(),
  }),
}))

describe('layout title / description / actions', () => {
  it('AdminLayout renders title, description and actions (actions are clickable)', () => {
    const onRefresh = vi.fn()
    render(
      <AdminLayout title="Bus Tracking" description="Real-time monitoring" actions={<button onClick={onRefresh}>Refresh</button>}>
        <p>body</p>
      </AdminLayout>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Bus Tracking' })).toBeTruthy()
    expect(screen.getByText('Real-time monitoring')).toBeTruthy()
    fireEvent.click(screen.getByText('Refresh'))
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(screen.getByText('body')).toBeTruthy()
  })

  it('AdminLayout nested in the shell still renders the header once', () => {
    render(
      <AdminLayout>
        <AdminLayout title="Inner title"><p>x</p></AdminLayout>
      </AdminLayout>,
    )
    expect(screen.getAllByRole('heading', { name: 'Inner title' })).toHaveLength(1)
  })

  it('AdminLayout without header props adds no heading', () => {
    render(<AdminLayout><p>plain</p></AdminLayout>)
    expect(screen.getByText('plain').parentElement?.querySelector('h1')).toBeNull()
  })

  it('StudentLayout renders its title', () => {
    render(<StudentLayout title="My Library"><p>body</p></StudentLayout>)
    expect(screen.getByRole('heading', { level: 1, name: 'My Library' })).toBeTruthy()
  })
})
