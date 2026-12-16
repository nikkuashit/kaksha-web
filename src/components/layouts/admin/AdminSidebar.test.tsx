import { describe, it, expect, vi, beforeEach } from 'vitest'
import '@/lib/i18n'
import { render, screen, fireEvent, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AdminSidebar } from './AdminSidebar'
import { buildAdminSections } from './adminNav'

let mockPath = '/admin/students'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: mockPath }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))

const sections = buildAdminSections(false)

const makeProps = () => ({
  sections,
  collapsed: false,
  onToggleCollapsed: vi.fn(),
  mobileOpen: false,
  onCloseMobile: vi.fn(),
  userName: 'Admin User',
  userRole: 'School Admin',
  userInitials: 'AU',
})

describe('AdminSidebar', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    mockPath = '/admin/students'
  })

  it('renders only the sections: one flat link each, no tree and no sub-pages', () => {
    render(<AdminSidebar {...makeProps()} />)
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(nav).getAllByRole('link')).toHaveLength(sections.length)
    expect(within(nav).queryAllByRole('button')).toHaveLength(0)
    expect(within(nav).queryByText('Admissions')).toBeNull()
    expect(within(nav).getByRole('link', { name: 'Finance' }).getAttribute('href')).toBe('/admin/fees')
    expect(screen.queryByLabelText('Find a page')).toBeNull()
  })

  it('highlights the active section with aria-current, also on detail pages', () => {
    mockPath = '/admin/students/abc/health'
    render(<AdminSidebar {...makeProps()} />)
    const current = screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page')
    expect(current).toHaveLength(1)
    expect(current[0].textContent).toContain('Students')
  })

  it('marks Dashboard on /admin and nothing on unknown paths', () => {
    mockPath = '/admin'
    const { unmount } = render(<AdminSidebar {...makeProps()} />)
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBe('page')
    unmount()
    mockPath = '/admin/nope'
    render(<AdminSidebar {...makeProps()} />)
    expect(screen.getAllByRole('link').some((l) => l.getAttribute('aria-current') === 'page')).toBe(false)
  })

  it('collapsed mode keeps aria-labels and titles, hides text', () => {
    render(<AdminSidebar {...makeProps()} collapsed />)
    const link = screen.getByRole('link', { name: 'Transport' })
    expect(link.getAttribute('title')).toBe('Transport')
    expect(link.textContent).toBe('')
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeTruthy()
  })

  it('collapse toggle calls back', () => {
    const props = makeProps()
    render(<AdminSidebar {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(props.onToggleCollapsed).toHaveBeenCalled()
  })

  it('mobile drawer shows labels even when collapsed and closes via the X button and backdrop', () => {
    const props = makeProps()
    const { container } = render(<AdminSidebar {...props} collapsed mobileOpen />)
    expect(screen.getByRole('link', { name: 'Transport' }).textContent).toBe('Transport')
    props.onCloseMobile.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(props.onCloseMobile).toHaveBeenCalledTimes(1)
    fireEvent.click(container.querySelector('[aria-hidden].fixed')!)
    expect(props.onCloseMobile).toHaveBeenCalledTimes(2)
  })

  it('shows the user block', () => {
    render(<AdminSidebar {...makeProps()} />)
    expect(screen.getByText('Admin User')).toBeTruthy()
    expect(screen.getByText('School Admin')).toBeTruthy()
  })

  it('returns to the last visited tab of a section within the session', () => {
    mockPath = '/admin/fees'
    const { unmount } = render(<AdminSidebar {...makeProps()} />)
    unmount()
    mockPath = '/admin/reports/fees'
    const first = render(<AdminSidebar {...makeProps()} />)
    first.unmount()
    mockPath = '/admin/students'
    render(<AdminSidebar {...makeProps()} />)
    expect(screen.getByRole('link', { name: 'Finance' }).getAttribute('href')).toBe('/admin/reports/fees')
    expect(screen.getByRole('link', { name: 'Classes' }).getAttribute('href')).toBe('/admin/grades')
  })

  it('shows the school initial next to the name when there is no logo', () => {
    render(<AdminSidebar {...makeProps()} orgName="Greenfield School" />)
    const aside = document.querySelector('aside')!
    expect(aside.querySelector('img')).toBeNull()
    expect(within(aside).getByText('G')).toBeTruthy()
    expect(within(aside).getByRole('heading', { name: 'Greenfield School' })).toBeTruthy()
  })

  it('shows the logo, and the letter again if the image is broken', () => {
    render(<AdminSidebar {...makeProps()} orgName="Greenfield School" logoUrl="https://cdn.example/g.png" />)
    const aside = document.querySelector('aside')!
    const img = aside.querySelector<HTMLImageElement>('img[src="https://cdn.example/g.png"]')!
    expect(img).toBeTruthy()
    expect(img.getAttribute('width')).toBe('36')
    fireEvent.error(img)
    expect(aside.querySelector('img')).toBeNull()
    expect(within(aside).getByText('G')).toBeTruthy()
  })

  it('collapsed rail shows only the logo with the school name as its alt text', () => {
    render(<AdminSidebar {...makeProps()} collapsed orgName="Greenfield School" logoUrl="https://cdn.example/g.png" />)
    expect(screen.getByAltText('Greenfield School logo')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Greenfield School' })).toBeNull()
  })
})
