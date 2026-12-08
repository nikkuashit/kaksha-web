import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import i18n from '@/lib/i18n'
import { ParentLayout } from './ParentLayout'
import { StaffLayout } from './StaffLayout'
import { StudentLayout } from './StudentLayout'

let mockPath = '/parent/attendance'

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
vi.mock('../notifications', () => ({ NotificationBell: () => <button aria-label="Notifications" /> }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { first_name: 'Sunita', last_name: 'Devi', username: 'sunita', email: 's@x.in', role: 'parent' },
    logout: vi.fn(),
  }),
}))

describe('portal layouts', () => {
  it('parent: bottom tab bar has 4 destinations + More, marks the active one', () => {
    render(<ParentLayout>content</ParentLayout>)
    const bar = screen.getByRole('navigation', { name: 'Quick navigation' })
    const links = within(bar).getAllByRole('link')
    expect(links).toHaveLength(4)
    expect(within(bar).getByRole('link', { name: /Attendance/ }).getAttribute('aria-current')).toBe('page')
    expect(within(bar).getByRole('link', { name: /Bus Tracking/ }).getAttribute('aria-current')).toBeNull()
    expect(within(bar).getByRole('button', { name: /More/ })).toBeTruthy()
  })

  it('More opens the drawer with every destination and Escape closes it', () => {
    render(<ParentLayout>content</ParentLayout>)
    fireEvent.click(screen.getByRole('button', { name: /More/ }))
    const drawer = screen.getByRole('dialog')
    expect(within(drawer).getAllByRole('link').length).toBeGreaterThan(4)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('switches to Hindi from the header and updates nav labels', async () => {
    render(<ParentLayout>content</ParentLayout>)
    fireEvent.click(screen.getByText('हिंदी').closest('button') as HTMLElement)
    expect(await screen.findAllByText('उपस्थिति')).not.toHaveLength(0)
    await i18n.changeLanguage('en')
  })

  it('staff and student expose their own 4 tabs', () => {
    mockPath = '/staff/classes'
    const { unmount } = render(<StaffLayout>x</StaffLayout>)
    const staffBar = screen.getByRole('navigation', { name: 'Quick navigation' })
    expect(within(staffBar).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/staff/classes',
      '/staff/attendance',
      '/staff/leave',
      '/staff/timetable',
    ])
    unmount()
    mockPath = '/student'
    render(<StudentLayout>x</StudentLayout>)
    const bar = screen.getByRole('navigation', { name: 'Quick navigation' })
    expect(within(bar).getByRole('link', { name: /Home/ }).getAttribute('aria-current')).toBe('page')
    expect(screen.getAllByRole('button', { name: 'Notifications' }).length).toBeGreaterThan(0)
  })
})
