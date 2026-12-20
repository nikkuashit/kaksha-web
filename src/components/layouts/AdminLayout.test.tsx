import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { AdminLayout } from './AdminLayout'

const mockPath = '/admin/students'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: mockPath }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('../auth/ProtectedRoute', () => ({ ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</> }))
vi.mock('../search/GlobalSearch', () => ({ GlobalSearch: () => <div data-testid="global-search" /> }))
vi.mock('../../lib/branding', () => ({ useBranding: () => ({ schoolName: 'Test School' }) }))
vi.mock('../notifications', () => ({ NotificationBell: () => <button aria-label="Notifications" /> }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../report-tools/ReportQueueIndicator', () => ({ ReportQueueIndicator: () => null }))
vi.mock('./SchoolSwitcher', () => ({ SchoolSwitcher: () => <div /> }))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { first_name: 'Asha', last_name: 'Rao', username: 'asha', email: 'a@x.in', role: 'school_admin' },
    logout: vi.fn(),
  }),
}))

describe('AdminLayout shell', () => {
  it('renders sections in the sidebar and the section tabs under the header', () => {
    render(
      <AdminLayout>
        <p>page body</p>
      </AdminLayout>
    )
    const side = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(side).getByRole('link', { name: 'Students' }).getAttribute('aria-current')).toBe('page')
    const tabs = screen.getByRole('navigation', { name: 'Section' })
    expect(within(tabs).getByRole('link', { name: 'Admissions' })).toBeTruthy()
    expect(within(side).queryByText('Admissions')).toBeNull()
    expect(screen.getByTestId('global-search')).toBeTruthy()
    expect(screen.getByText('page body')).toBeTruthy()
  })

  it('does not nest a second shell when wrapped again', () => {
    render(
      <AdminLayout>
        <AdminLayout>
          <p>inner</p>
        </AdminLayout>
      </AdminLayout>
    )
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' })).toHaveLength(1)
  })

  it('puts every page in one centred container with the same width and spacing', () => {
    const { container } = render(
      <AdminLayout>
        <p>page body</p>
      </AdminLayout>
    )
    const page = container.querySelector('[data-admin-page]')
    expect(page?.getAttribute('data-admin-page')).toBe('default')
    expect(page?.className).toContain('mx-auto')
    expect(page?.className).toContain('max-w-7xl')
    expect(page?.className).toContain('space-y-6')
    expect(page).toContainElement(screen.getByText('page body'))
  })

  it.each([
    ['wide', null],
    ['narrow', 'max-w-4xl'],
  ] as const)('the %s width changes only the width cap', (width, cap) => {
    const { container } = render(
      <AdminLayout width={width}>
        <p>page body</p>
      </AdminLayout>
    )
    const page = container.querySelector('[data-admin-page]')
    expect(page?.getAttribute('data-admin-page')).toBe(width)
    expect(page?.className).toContain('space-y-6')
    expect(page?.className.includes('max-w-7xl')).toBe(false)
    if (cap) { expect(page?.className).toContain(cap) } else { expect(page?.className).not.toMatch(/max-w-/) }
  })

  it('shows the shared page header when a page passes a title', () => {
    render(
      <AdminLayout title="Fee heads" description="What you charge">
        <p>body</p>
      </AdminLayout>
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Fee heads' }).className).toContain('sm:text-3xl')
  })
})

