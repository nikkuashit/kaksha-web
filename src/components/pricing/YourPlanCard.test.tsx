import { describe, it, expect, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { YourPlanCard } from './YourPlanCard'
import { API, orgQuote, renderWithClient } from './pricingTestData'

beforeEach(() => localStorage.setItem('token', 't'))

describe('YourPlanCard', () => {
  it('shows students, enabled modules only, the plan and the estimate with the not-active notice', async () => {
    server.use(http.get(`${API}/tenants/my-organization/quote/`, () => HttpResponse.json(orgQuote())))
    renderWithClient(<YourPlanCard />)
    expect((await screen.findByTestId('plan-students')).textContent).toBe('100')
    expect(screen.getByTestId('plan-tier').textContent).toBe('Standard')
    const modules = within(screen.getByTestId('plan-modules')).getAllByRole('listitem').map((li) => li.textContent)
    expect(modules).toEqual(['Transport'])
    expect(screen.getByRole('note').textContent).toContain('Billing is not active yet')
    expect(screen.getByTestId('quote-payable').textContent).toBe('₹0.00')
  })

  it('draws a progress bar per channel with the usage against the allowance', async () => {
    server.use(http.get(`${API}/tenants/my-organization/quote/`, () => HttpResponse.json(orgQuote())))
    renderWithClient(<YourPlanCard />)
    const wa = await screen.findByTestId('usage-whatsapp')
    const bar = within(wa).getByRole('progressbar')
    // 450 used of 300 included: capped at 100%, flagged as over the allowance
    expect(bar.getAttribute('aria-valuenow')).toBe('100')
    expect(bar.getAttribute('aria-label')).toBe('WhatsApp: 450 used of 300')
    expect(wa.textContent).toContain('150 over the allowance')
    const sms = within(screen.getByTestId('usage-sms')).getByRole('progressbar')
    expect(sms.getAttribute('aria-valuenow')).toBe('25') // 50 of 200
    expect(screen.getAllByRole('progressbar')).toHaveLength(3)
  })

  it('says so when there is no notification add-on', async () => {
    const q = orgQuote()
    server.use(http.get(`${API}/tenants/my-organization/quote/`, () =>
      HttpResponse.json({ ...q, plan: { ...q.plan, notification_tier: null } })))
    renderWithClient(<YourPlanCard />)
    expect((await screen.findByTestId('plan-tier')).textContent).toBe('No notification add-on')
  })

  it('shows an alert with a retry when the plan cannot be loaded', async () => {
    server.use(http.get(`${API}/tenants/my-organization/quote/`, () => HttpResponse.json({}, { status: 500 })))
    renderWithClient(<YourPlanCard />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('We could not load your plan')
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeTruthy()
  })
})
