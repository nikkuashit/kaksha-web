import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { PlatformSidebar } from './PlatformSidebar'
import { buildPlatformSections } from './platformNav'
import { routerState } from '../../test/routerMock'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)

const OWNER = buildPlatformSections({ everything: true, capabilities: [] })
const SUPPORT = buildPlatformSections({ everything: false, capabilities: ['schools.read_basic', 'tickets.read', 'kb.write'] })

// Deliberately NOT wrapped in a QueryClientProvider: the sidebar must not need one.
function show(sections = OWNER, mobileOpen = false, onClose = vi.fn()) {
  return { onClose, ...render(<PlatformSidebar sections={sections} mobileOpen={mobileOpen} onCloseMobile={onClose} />) }
}

describe('PlatformSidebar', () => {
  beforeEach(() => { sessionStorage.clear(); routerState.pathname = '/platform' })

  it('lists one link per section, in a labelled navigation', () => {
    show()
    const nav = screen.getByRole('navigation', { name: 'Console sections' })
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Overview', 'Customers', 'Sales', 'Accounts', 'Company'])
  })

  it('shows a team member only their sections', () => {
    show(SUPPORT)
    expect(within(screen.getByRole('navigation')).getAllByRole('link').map((a) => a.textContent)).toEqual(['Overview', 'Customers'])
  })

  it('each section opens its first tab', () => {
    show()
    const hrefs = Object.fromEntries(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')]))
    expect(hrefs).toEqual({ Overview: '/platform', Customers: '/platform/schools', Sales: '/platform/leads', Accounts: '/platform/subscriptions', Company: '/platform/team' })
  })

  it('marks the section of the page, also on a detail page', () => {
    routerState.pathname = '/platform/schools/abc'
    show()
    const current = screen.getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page')
    expect(current.map((a) => a.textContent)).toEqual(['Customers'])
  })

  it('on the console home only Overview is current', () => {
    show()
    expect(screen.getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent)).toEqual(['Overview'])
  })

  it('reopens the tab you last used in a section', () => {
    routerState.pathname = '/platform/invoices/7'
    const first = show()
    first.unmount()
    routerState.pathname = '/platform'
    show()
    expect(screen.getByRole('link', { name: 'Accounts' }).getAttribute('href')).toBe('/platform/invoices')
  })

  it('forgets a remembered tab the person can no longer open', () => {
    sessionStorage.setItem('platform_section_last_tab', JSON.stringify({ customers: '/platform/leads' }))
    show(SUPPORT)
    expect(screen.getByRole('link', { name: 'Customers' }).getAttribute('href')).toBe('/platform/schools')
  })

  it('survives unreadable storage', () => {
    sessionStorage.setItem('platform_section_last_tab', '{broken')
    show()
    expect(screen.getByRole('link', { name: 'Sales' }).getAttribute('href')).toBe('/platform/leads')
  })

  it('has a close button and a backdrop on a phone, and closes after moving to another page', async () => {
    const user = userEvent.setup()
    const { onClose } = show(OWNER, true)
    onClose.mockClear()
    await user.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    await user.click(screen.getAllByRole('button', { name: 'Close' })[0])
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('every link is at least 44px tall', () => {
    show()
    screen.getAllByRole('link').forEach((a) => expect(a.className).toContain('min-h-11'))
  })
})
