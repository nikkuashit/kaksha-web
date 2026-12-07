import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import '@/lib/i18n'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Home } from 'lucide-react'
import { SectionTabs } from './SectionTabs'
import { buildAdminSections } from './adminNav'
import type { NavSection } from '../navTypes'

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
const scrollSpy = vi.fn()

describe('SectionTabs', () => {
  beforeEach(() => {
    scrollSpy.mockClear()
    Element.prototype.scrollIntoView = scrollSpy
  })
  afterEach(() => {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
  })

  it('renders the active section tabs in a Section navigation', () => {
    mockPath = '/admin/students'
    render(<SectionTabs sections={sections} />)
    const nav = screen.getByRole('navigation', { name: 'Section' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(
      sections.find((s) => s.id === 'students')!.items.map((i) => i.fallback)
    )
    const current = links.filter((l) => l.getAttribute('aria-current') === 'page')
    expect(current).toHaveLength(1)
    expect(current[0].textContent).toBe('Students')
  })

  it('keeps the parent tab active on detail routes', () => {
    mockPath = '/admin/students/abc/health'
    render(<SectionTabs sections={sections} />)
    expect(screen.getByRole('link', { name: 'Students' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Admissions' }).getAttribute('aria-current')).toBeNull()
  })

  it('switches tabs with the section (cross-section report page)', () => {
    mockPath = '/admin/reports/fees'
    render(<SectionTabs sections={sections} />)
    expect(screen.getByRole('link', { name: 'Fee reports' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Fees' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Admissions' })).toBeNull()
  })

  it('renders nothing for unknown paths and for sections with a single item', () => {
    mockPath = '/admin/nope'
    const { container, unmount } = render(<SectionTabs sections={sections} />)
    expect(container.firstChild).toBeNull()
    unmount()
    const single: NavSection[] = [
      {
        id: 'solo',
        label: 'solo',
        fallback: 'Solo',
        icon: Home,
        href: '/admin/solo',
        items: [{ id: 'solo', label: 'solo', fallback: 'Solo', href: '/admin/solo' }],
      },
    ]
    mockPath = '/admin/solo'
    const r = render(<SectionTabs sections={single} />)
    expect(r.container.firstChild).toBeNull()
  })

  it('scrolls the active tab into view', () => {
    mockPath = '/admin/library/issues'
    render(<SectionTabs sections={sections} />)
    expect(scrollSpy).toHaveBeenCalled()
    const target = scrollSpy.mock.instances[0] as HTMLElement
    expect(target.textContent).toBe('Issues')
  })

  it('shows the section title and omits super-admin tabs for school admins', () => {
    mockPath = '/admin/settings'
    render(<SectionTabs sections={sections} />)
    expect(screen.getByText('System')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Organizations' })).toBeNull()
  })
})
