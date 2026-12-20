import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { PlatformLayout } from './PlatformLayout'
import type { PlatformMe } from '../../services/api/platformApi'
import { routerState } from '../../test/routerMock'

let mockUser: { role: string; first_name: string; last_name: string; username: string } = { role: 'platform_staff', first_name: 'Riya', last_name: 'Shah', username: 'riya' }
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser, logout: vi.fn() }) }))
vi.mock('../auth/ProtectedRoute', () => ({ PlatformRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
const api = vi.hoisted(() => ({ me: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const me = (role: PlatformMe['role'], capabilities: string[], everything = false): PlatformMe => ({
  username: 'x', email: 'x@k.in', first_name: 'X', last_name: '', role, role_label: role, capabilities, everything, must_change_password: false,
})

function show() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PlatformLayout><p>page body</p></PlatformLayout></QueryClientProvider>)
}

describe('PlatformLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    routerState.pathname = '/platform'
    mockUser = { role: 'platform_staff', first_name: 'Riya', last_name: 'Shah', username: 'riya' }
  })

  it('shows a team member only their sections, with that section\'s pages as tabs', async () => {
    routerState.pathname = '/platform/leads'
    api.me.mockResolvedValue(me('sales', ['leads.read', 'trials.read', 'demos.read', 'funnel.read', 'me.read']))
    show()
    expect(await screen.findByText('Sales and marketing')).toBeTruthy()
    const sidebar = screen.getByRole('navigation', { name: 'Console sections' })
    expect(within(sidebar).getAllByRole('link').map((a) => a.textContent)).toEqual(['Overview', 'Sales'])
    const tabs = screen.getByRole('navigation', { name: 'Section pages' })
    expect(within(tabs).getAllByRole('link').map((a) => a.textContent)).toEqual(['Leads', 'Trials', 'Funnel'])
    expect(screen.queryByRole('link', { name: 'Team' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Message templates' })).toBeNull()      // owner only
    expect(screen.getByText('page body')).toBeTruthy()
  })

  it('puts My profile in the user menu, not in the sidebar', async () => {
    api.me.mockResolvedValue(me('sales', ['leads.read', 'me.read']))
    const user = userEvent.setup()
    show()
    await screen.findByText('Sales and marketing')
    expect(screen.queryByRole('link', { name: 'My profile' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'User menu' }))
    expect((screen.getByRole('menuitem', { name: 'My profile' }) as HTMLAnchorElement).getAttribute('href')).toBe('/platform/profile')
  })

  it('gives the owner every section, the Company tabs, and a way back to the school console', async () => {
    routerState.pathname = '/platform/team'
    mockUser = { role: 'super_admin', first_name: 'Asha', last_name: 'Owner', username: 'boss' }
    api.me.mockResolvedValue(me('owner', [], true))
    const user = userEvent.setup()
    show()
    const tabs = await screen.findByRole('navigation', { name: 'Section pages' })
    expect(within(tabs).getAllByRole('link').map((a) => a.textContent)).toEqual(['Team', 'Audit', 'Settings', 'Pricing', 'Message templates'])
    expect((within(tabs).getByRole('link', { name: 'Message templates' }) as HTMLAnchorElement).getAttribute('href')).toBe('/platform/message-templates')
    expect(within(screen.getByRole('navigation', { name: 'Console sections' })).getAllByRole('link')).toHaveLength(5)
    await user.click(screen.getByRole('button', { name: 'User menu' }))
    expect((screen.getByRole('menuitem', { name: 'School console' }) as HTMLAnchorElement).getAttribute('href')).toBe('/admin')
  })

  it('keeps the section and tab of a detail page highlighted', async () => {
    routerState.pathname = '/platform/schools/5'
    mockUser = { role: 'super_admin', first_name: 'Asha', last_name: 'Owner', username: 'boss' }
    api.me.mockResolvedValue(me('owner', [], true))
    show()
    const tabs = await screen.findByRole('navigation', { name: 'Section pages' })
    const current = (nav: HTMLElement) => within(nav).getAllByRole('link').filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent)
    expect(current(tabs)).toEqual(['Schools'])
    expect(current(screen.getByRole('navigation', { name: 'Console sections' }))).toEqual(['Customers'])
    expect(screen.getByText('page body')).toBeTruthy()
  })

  it('does not offer the school console to team members', async () => {
    api.me.mockResolvedValue(me('support', ['me.read']))
    const user = userEvent.setup()
    show()
    await screen.findByText('Support')
    await user.click(screen.getByRole('button', { name: 'User menu' }))
    expect(screen.queryByRole('menuitem', { name: 'School console' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeTruthy()
  })
})
