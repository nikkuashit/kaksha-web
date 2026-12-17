import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { PlatformLayout } from './PlatformLayout'
import type { PlatformMe } from '../../services/api/platformApi'

let mockUser: { role: string; first_name: string; last_name: string; username: string } = { role: 'platform_staff', first_name: 'Riya', last_name: 'Shah', username: 'riya' }
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser, logout: vi.fn() }) }))
vi.mock('../auth/ProtectedRoute', () => ({ PlatformRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
  useLocation: () => ({ pathname: '/platform' }),
}))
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
    mockUser = { role: 'platform_staff', first_name: 'Riya', last_name: 'Shah', username: 'riya' }
  })

  it('shows a team member only the menu their capabilities allow, with no Team tab', async () => {
    api.me.mockResolvedValue(me('sales', ['leads.read', 'me.read']))
    show()
    expect(await screen.findByText('Sales and marketing')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'My profile' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Team' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Message templates' })).toBeNull()      // owner only
    expect(screen.getByText('page body')).toBeTruthy()
  })

  it('gives the owner the Team tab and a way back to the school console', async () => {
    mockUser = { role: 'super_admin', first_name: 'Asha', last_name: 'Owner', username: 'boss' }
    api.me.mockResolvedValue(me('owner', [], true))
    const user = userEvent.setup()
    show()
    expect(await screen.findByRole('link', { name: 'Team' })).toBeTruthy()
    const templates = screen.getByRole('link', { name: 'Message templates' }) as HTMLAnchorElement
    expect(templates.getAttribute('href')).toBe('/platform/message-templates')
    await user.click(screen.getByRole('button', { name: 'User menu' }))
    const back = screen.getByRole('menuitem', { name: 'School console' }) as HTMLAnchorElement
    expect(back.getAttribute('href')).toBe('/admin')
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
