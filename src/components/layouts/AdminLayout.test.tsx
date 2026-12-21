import { describe, it, expect, vi, afterEach, type Mock } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { PHONE_QUERY } from '../../hooks/useMediaQuery'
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

  describe('on a phone', () => {
    const setPhone = (isPhone: boolean) => {
      ;(window.matchMedia as unknown as Mock).mockImplementation((query: string) => ({
        matches: isPhone && query === PHONE_QUERY,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    }
    afterEach(() => setPhone(false))

    it('keeps the header to menu, search, bell and user, with the other controls in a row below it', () => {
      setPhone(true)
      render(<AdminLayout><p>body</p></AdminLayout>)
      const header = screen.getByRole('banner')
      const row = screen.getByTestId('header-context-row')
      expect(within(header).queryByRole('group', { name: 'Language' })).toBeNull()
      expect(within(row).getByRole('group', { name: 'Language' })).toBeInTheDocument()
      expect(within(header).getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
      expect(within(header).getByRole('button', { name: 'Open menu' })).toBeInTheDocument()
    })

    it('shows each control once, in the header on a computer and in the row on a phone', () => {
      setPhone(false)
      const { unmount } = render(<AdminLayout><p>body</p></AdminLayout>)
      expect(screen.queryByTestId('header-context-row')).toBeNull()
      expect(within(screen.getByRole('banner')).getAllByRole('group', { name: 'Language' })).toHaveLength(1)
      unmount()
      setPhone(true)
      render(<AdminLayout><p>body</p></AdminLayout>)
      expect(screen.getAllByRole('group', { name: 'Language' })).toHaveLength(1)
    })

    it('touch targets in the header are at least 44px', () => {
      setPhone(true)
      render(<AdminLayout><p>body</p></AdminLayout>)
      for (const name of ['Open menu', 'User menu']) {
        expect(screen.getByRole('button', { name }).className).toContain('min-h-11')
      }
    })
  })
})

