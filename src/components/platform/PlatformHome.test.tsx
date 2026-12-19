import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import { PlatformHome } from './PlatformHome'
import type { Overview } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)

let mockRole = 'platform_staff'
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { first_name: 'Riya', last_name: 'Shah', username: 'riya', role: mockRole } }) }))
const state = vi.hoisted(() => ({ me: { data: undefined as unknown, isError: false } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => state.me }))
const api = vi.hoisted(() => ({ overview: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, overview: api.overview } }
})

const FULL: Overview = {
  schools: { total: 12, active_schools: 11, students: 3400, new_last_30_days: 3,
    by_state: { active: 7, trial: 4, suspended: 1, cancelled: 0, expired: 0, none: 0 },
    trials_ending_soon: [{ id: 's1', name: 'Sunrise Public School', slug: 'sunrise', ends: '2026-12-24' }] },
  usage: { period: '2026-12', by_channel: { whatsapp: { messages: 120, cost: '42.00' }, sms: { messages: 10, cost: '2.00' } }, total_cost: '44.00' },
}

describe('PlatformHome tickets', () => {
  it('shows the support queue numbers when the server sends them', async () => {
    state.me = { data: { role: 'support' }, isError: false }
    api.overview.mockResolvedValue({ tickets: { open: 4, waiting_for_school: 2, unassigned: 3, overdue: 1, urgent: 2 } })
    renderWithClient(<PlatformHome />)
    expect((await screen.findByTestId('ov-t-open')).textContent).toBe('4')
    expect(screen.getByTestId('ov-t-overdue').textContent).toBe('1')
    expect(screen.getByTestId('ov-t-unassigned').textContent).toBe('3')
    expect((screen.getByRole('link', { name: 'Tickets' }) as HTMLAnchorElement).getAttribute('href')).toBe('/platform/tickets')
  })
})

describe('PlatformHome', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRole = 'platform_staff'
    state.me = { data: { role: 'accounts' }, isError: false }
    api.overview.mockResolvedValue(FULL)
  })

  it('greets by name and explains what the role is for, with the privacy promise', () => {
    renderWithClient(<PlatformHome />)
    expect(screen.getByRole('heading', { name: 'Welcome, Riya Shah' })).toBeTruthy()
    expect(screen.getByText('You are signed in as: Accounts.')).toBeTruthy()
    expect(screen.getByTestId('role-area').textContent).toMatch(/Subscriptions, invoices, payments/)
    expect(screen.getByText(/never shows student, parent, health or marks data/)).toBeTruthy()
  })

  it('shows the school numbers: totals, students as a count, states, and trials about to end with a link', async () => {
    renderWithClient(<PlatformHome />)
    expect((await screen.findByTestId('ov-total')).textContent).toBe('12')
    expect(screen.getByTestId('ov-students').textContent).toBe('3,400')
    expect(screen.getByTestId('ov-new').textContent).toBe('3')
    const states = screen.getByTestId('ov-states')
    expect(within(states).getByText('Active: 7')).toBeTruthy()
    expect(within(states).getByText('Trial: 4')).toBeTruthy()
    expect(within(states).queryByText(/Cancelled/)).toBeNull()                    // zero states are left out
    const link = within(screen.getByTestId('ov-trials')).getByRole('link', { name: 'Sunrise Public School' })
    expect(link.getAttribute('href')).toBe('/platform/schools/s1')
  })

  it('shows this month\'s messages and cost per channel', async () => {
    renderWithClient(<PlatformHome />)
    expect((await screen.findByTestId('ov-cost')).textContent).toBe('₹44.00')
    expect(screen.getByText(/WhatsApp: 120 · ₹42\.00/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Messages this month (2026-12)' })).toBeTruthy()
  })

  it('shows only the blocks the server sent (a sales person has no cost block)', async () => {
    api.overview.mockResolvedValue({ schools: FULL.schools })
    renderWithClient(<PlatformHome />)
    await screen.findByTestId('ov-total')
    expect(screen.queryByTestId('ov-cost')).toBeNull()
  })

  it('gives the owner a clear way into the school console, and nobody else', () => {
    state.me = { data: { role: 'owner' }, isError: false }
    mockRole = 'super_admin'
    const { unmount } = renderWithClient(<PlatformHome />)
    expect((screen.getByRole('link', { name: 'Open the school console' }) as HTMLAnchorElement).getAttribute('href')).toBe('/admin')
    unmount()
    mockRole = 'platform_staff'
    renderWithClient(<PlatformHome />)
    expect(screen.queryByRole('link', { name: 'Open the school console' })).toBeNull()
  })

  it('says so when the details cannot be loaded', () => {
    state.me = { data: undefined, isError: true }
    renderWithClient(<PlatformHome />)
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load your details/)
  })
})
