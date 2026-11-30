import { describe, it, expect, vi, beforeEach } from 'vitest'
import '@/lib/i18n'
import { render, screen, fireEvent } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AdminSidebar } from './AdminSidebar'
import { buildAdminNavigation } from './adminNav'

let mockPath = '/admin/students'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: mockPath }),
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))

const baseProps = {
  navigation: buildAdminNavigation(false),
  collapsed: false,
  onToggleCollapsed: vi.fn(),
  mobileOpen: false,
  onCloseMobile: vi.fn(),
  userName: 'Admin User',
  userRole: 'School Admin',
  userInitials: 'AU',
}

describe('AdminSidebar', () => {
  beforeEach(() => {
    localStorage.clear()
    mockPath = '/admin/students'
  })

  it('expands the group of the active page and marks the page current', () => {
    render(<AdminSidebar {...baseProps} />)
    const link = screen.getByRole('link', { name: 'Students' })
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /Students/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('keeps manually opened groups open and persists them', () => {
    render(<AdminSidebar {...baseProps} />)
    const transport = screen.getByRole('button', { name: /Transport/ })
    expect(transport).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(transport)
    expect(transport).toHaveAttribute('aria-expanded', 'true')
    expect(JSON.parse(localStorage.getItem('admin_sidebar_expanded') ?? '[]')).toContain('transport')
  })

  it('filters pages with the search box', () => {
    render(<AdminSidebar {...baseProps} />)
    fireEvent.change(screen.getByLabelText('Find a page'), { target: { value: 'vehic' } })
    expect(screen.getByRole('link', { name: 'Vehicles' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Students' })).not.toBeInTheDocument()
  })

  it('shows Organizations only for super admins', () => {
    const labels = (isSuper: boolean) =>
      buildAdminNavigation(isSuper).flatMap((e) => ('items' in e ? e.items.map((i) => i.label) : [e.label]))
    expect(labels(false)).not.toContain('Organizations')
    expect(labels(true)).toContain('Organizations')
  })
})
