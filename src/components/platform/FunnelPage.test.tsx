import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import { FunnelPage } from './FunnelPage'
import type { Funnel } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)

const api = vi.hoisted(() => ({ funnel: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const FUNNEL: Funnel = {
  leads: { by_status: { new: 5, contacted: 3, demo_booked: 2, trial: 1, won: 2, lost: 2 }, total: 15, win_rate_percent: 50, follow_ups_due: 3 },
  onboarding: [
    { step: 'signed_up', schools: 20, percent: 100 }, { step: 'students', schools: 14, percent: 70 }, { step: 'attendance', schools: 9, percent: 45 },
    { step: 'first_fee', schools: 4, percent: 20 }, { step: 'parents', schools: 3, percent: 15 },
  ],
  stuck: [{ id: 's1', name: 'Sleepy School', city: 'Korba', days: 20 }],
}

describe('FunnelPage', () => {
  beforeEach(() => { vi.clearAllMocks(); api.funnel.mockResolvedValue(FUNNEL) })

  it('summarises the leads: total, win rate and follow-ups', async () => {
    renderWithClient(<FunnelPage />)
    expect((await screen.findByTestId('fn-summary')).textContent).toBe('15 leads · 50% of closed leads were won · 3 follow-ups due')
    expect(within(screen.getByTestId('fn-lead-new')).getByText('5')).toBeTruthy()
    expect(within(screen.getByTestId('fn-lead-lost')).getByText('2')).toBeTruthy()
  })

  it('shows how far new schools get, step by step', async () => {
    renderWithClient(<FunnelPage />)
    await screen.findByTestId('fn-step-signed_up')
    for (const [step, n] of [['signed_up', '20'], ['students', '14'], ['attendance', '9'], ['first_fee', '4'], ['parents', '3']] as const) {
      expect(within(screen.getByTestId(`fn-step-${step}`)).getByText(n)).toBeTruthy()
    }
    expect(screen.getByText('Collected a first fee')).toBeTruthy()
  })

  it('lists schools that are stuck, linking to them', async () => {
    renderWithClient(<FunnelPage />)
    const list = await screen.findByTestId('fn-stuck-list')
    expect((within(list).getByRole('link', { name: 'Sleepy School' }) as HTMLAnchorElement).getAttribute('href')).toBe('/platform/schools/s1')
    expect(list.textContent).toMatch(/Korba · 20 days ago/)
  })

  it('handles no closed leads and nobody stuck', async () => {
    api.funnel.mockResolvedValue({ ...FUNNEL, leads: { ...FUNNEL.leads, win_rate_percent: null, follow_ups_due: 0, total: 1 }, stuck: [] })
    renderWithClient(<FunnelPage />)
    expect((await screen.findByTestId('fn-summary')).textContent).toBe('1 lead')
    expect(screen.getByText('No school is stuck right now.')).toBeTruthy()
  })

  it('says so when it cannot load', async () => {
    api.funnel.mockRejectedValue(new Error('x'))
    renderWithClient(<FunnelPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the funnel/)
  })
})
