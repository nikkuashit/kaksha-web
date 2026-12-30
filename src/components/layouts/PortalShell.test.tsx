import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import i18n from '@/lib/i18n'
import { ParentLayout } from './ParentLayout'
import { StaffLayout } from './StaffLayout'
import { StudentLayout } from './StudentLayout'

let mockPath = '/parent/attendance'
let mockBranding: { schoolName: string; logoUrl: string | null; coverUrl: string | null; themeColor?: string | null } = {
  schoolName: 'Sunrise Public School',
  logoUrl: null,
  coverUrl: null,
}

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: mockPath }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))
vi.mock('../../lib/branding', () => ({ useBranding: () => mockBranding }))
vi.mock('../auth/ProtectedRoute', () => ({ ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</> }))
vi.mock('../search/GlobalSearch', () => ({ GlobalSearch: () => <div data-testid="global-search" /> }))
vi.mock('../notifications', () => ({ NotificationBell: () => <button aria-label="Notifications" /> }))
vi.mock('../report-tools/SystemBannerStack', () => ({ SystemBannerStack: () => null }))
vi.mock('../studentLeave/PendingLeaveBadge', () => ({ PendingLeaveBadge: () => null }))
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

  it('desktop sidebar lists sections and the header shows the active section as tabs', () => {
    mockPath = '/parent/attendance'
    render(<ParentLayout>content</ParentLayout>)
    const side = screen.getAllByRole('navigation', { name: 'Main navigation' })[0]
    const sectionLinks = within(side).getAllByRole('link').map((a) => a.textContent)
    expect(sectionLinks).toEqual(['Home', 'My children', 'Requests', 'Updates'])
    expect(within(side).getByRole('link', { name: 'My children' }).getAttribute('aria-current')).toBe('page')
    const tabs = screen.getByRole('navigation', { name: 'Section' })
    expect(within(tabs).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/parent/children',
      '/parent/attendance',
      '/parent/results',
    ])
  })

  it('a section with one page (Home) shows no tab row', () => {
    mockPath = '/parent'
    render(<ParentLayout>content</ParentLayout>)
    expect(screen.queryByRole('navigation', { name: 'Section' })).toBeNull()
  })

  it('staff and student also group their pages into sections', () => {
    mockPath = '/staff/attendance-analytics'
    const { unmount } = render(<StaffLayout>x</StaffLayout>)
    const side = screen.getAllByRole('navigation', { name: 'Main navigation' })[0]
    expect(within(side).getAllByRole('link').map((a) => a.textContent)).toEqual(
      ['Home', 'Teaching', 'Attendance', 'Grades', 'Students', 'My account'])
    expect(within(screen.getByRole('navigation', { name: 'Section' })).getAllByRole('link').map((a) => a.getAttribute('href')))
      .toEqual(['/staff/attendance', '/staff/attendance-analytics'])
    unmount()
    mockPath = '/student/grades'
    render(<StudentLayout>x</StudentLayout>)
    const sideS = screen.getAllByRole('navigation', { name: 'Main navigation' })[0]
    expect(within(sideS).getAllByRole('link').map((a) => a.textContent)).toEqual(['Home', 'Study', 'My account'])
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

  describe('school branding', () => {
    beforeEach(() => {
      mockPath = '/parent/attendance'
      mockBranding = { schoolName: 'Sunrise Public School', logoUrl: null, coverUrl: null }
    })

    it('shows the school initial and name when there is no logo', () => {
      render(<ParentLayout>x</ParentLayout>)
      expect(screen.getAllByText('S').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Sunrise Public School').length).toBeGreaterThan(0)
      expect(document.querySelector('aside img')).toBeNull()
    })

    it('uses the blue accent without a theme colour and the theme (primary) colours with one', () => {
      const { unmount } = render(<ParentLayout>x</ParentLayout>)
      expect(document.querySelector('aside .bg-blue-600')).toBeTruthy()
      expect(document.querySelector('aside .bg-primary')).toBeNull()
      unmount()
      mockBranding = { ...mockBranding, themeColor: '#15803d' }
      render(<ParentLayout>x</ParentLayout>)
      expect(document.querySelector('aside .bg-blue-600')).toBeNull()
      expect(document.querySelector('aside .bg-primary.text-primary-foreground')).toBeTruthy()
    })

    it('shows the logo image when set, and falls back to the letter if it fails to load', () => {
      mockBranding = { ...mockBranding, logoUrl: 'https://cdn.example/logo.png' }
      render(<ParentLayout>x</ParentLayout>)
      const img = document.querySelector<HTMLImageElement>('aside img[src="https://cdn.example/logo.png"]')!
      expect(img).toBeTruthy()
      expect(img.getAttribute('loading')).toBe('eager')
      fireEvent.error(img)
      expect(document.querySelector('aside img[src="https://cdn.example/logo.png"]')).toBeNull()
      expect(screen.getAllByText('S').length).toBeGreaterThan(0)
    })

    it('puts the cover behind the parent and student header but not the staff one', () => {
      mockBranding = { ...mockBranding, coverUrl: 'https://cdn.example/cover.jpg' }
      const { unmount } = render(<ParentLayout>x</ParentLayout>)
      expect(screen.getByTestId('portal-cover')).toBeTruthy()
      expect(screen.getByTestId('portal-cover').getAttribute('aria-hidden')).toBe('true')
      unmount()
      mockPath = '/staff/classes'
      const staff = render(<StaffLayout>x</StaffLayout>)
      expect(screen.queryByTestId('portal-cover')).toBeNull()
      staff.unmount()
      mockPath = '/student'
      render(<StudentLayout>x</StudentLayout>)
      expect(screen.getByTestId('portal-cover')).toBeTruthy()
    })

    it('drops a broken cover image quietly', () => {
      mockBranding = { ...mockBranding, coverUrl: 'https://cdn.example/cover.jpg' }
      render(<ParentLayout>x</ParentLayout>)
      fireEvent.error(screen.getByTestId('school-cover'))
      expect(screen.queryByTestId('school-cover')).toBeNull()
    })
  })
})

describe('portal shell is mounted once (no refresh of the nav bar and top bar between pages)', () => {
  it.each([
    ['parent', ParentLayout],
    ['staff', StaffLayout],
    ['student', StudentLayout],
  ] as const)('%s: a page that wraps itself in the layout inside the shell adds no second shell', (portal, Layout) => {
    render(
      <Layout>
        <Layout>page body</Layout>
      </Layout>
    )
    expect(document.querySelectorAll(`[data-portal="${portal}"]`)).toHaveLength(1)
    expect(screen.getAllByRole('navigation', { name: 'Quick navigation' })).toHaveLength(1)
    expect(screen.getAllByText('page body')).toHaveLength(1)
  })

  it('moving to another page keeps the very same sidebar and header elements', () => {
    const { container, rerender } = render(
      <ParentLayout>
        <ParentLayout>page A</ParentLayout>
      </ParentLayout>
    )
    const shell = container.querySelector('[data-portal="parent"]')
    const aside = container.querySelector('aside')
    const header = container.querySelector('header')
    expect(shell && aside && header).toBeTruthy()
    rerender(
      <ParentLayout>
        <ParentLayout>page B</ParentLayout>
      </ParentLayout>
    )
    expect(screen.getByText('page B')).toBeInTheDocument()
    expect(container.querySelector('[data-portal="parent"]')).toBe(shell)
    expect(container.querySelector('aside')).toBe(aside)
    expect(container.querySelector('header')).toBe(header)
  })

  it('the student page title still shows when the layout is inside the shell', () => {
    render(
      <StudentLayout>
        <StudentLayout title="My results">body</StudentLayout>
      </StudentLayout>
    )
    expect(screen.getByRole('heading', { level: 1, name: 'My results' })).toBeInTheDocument()
  })
})

