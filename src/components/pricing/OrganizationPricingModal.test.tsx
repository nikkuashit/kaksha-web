import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { OrganizationPricingModal } from './OrganizationPricingModal'
import { API, TIERS, orgQuote, renderWithClient } from './pricingTestData'
import type { Organization } from '../../services/api/tenantsApi'

const noop = vi.fn()

const org = {
  id: 'o1', name: 'Demo School', slug: 'demo', domain: null, email: 'a@b.c', phone: '', is_active: true, is_verified: true,
  school: null, created_at: '', subscription: { id: 's', status: 'active', start_date: '', end_date: '', plan: { id: 'p', name: 'Std', slug: 's', price: 0, billing_period: 'monthly', features: {} } },
} as Organization

const featureState = (overrides: Record<string, boolean> = {}, notifications = true) => ({
  features: {
    transport: true, hr: true, notifications, notify_whatsapp: notifications, notify_sms: notifications, notify_voice: notifications,
  },
  plan_features: {}, overrides, subscription_status: 'active',
})

const calls: { kind: string; body: Record<string, unknown> }[] = []

function useApi(state = featureState()) {
  calls.length = 0
  server.use(
    http.get(`${API}/tenants/organizations/o1/quote/`, () => HttpResponse.json(orgQuote())),
    http.get(`${API}/tenants/pricing/notification-tiers/`, () => HttpResponse.json(TIERS)),
    http.get(`${API}/tenants/organizations/o1/features/`, () => HttpResponse.json(state)),
    http.patch(`${API}/tenants/organizations/o1/features/`, async ({ request }) => {
      const body = (await request.json()) as { features: Record<string, boolean | null> }
      calls.push({ kind: 'feature', body: body.features })
      return HttpResponse.json(featureState(body.features as Record<string, boolean>))
    }),
    http.patch(`${API}/tenants/organizations/o1/subscription-pricing/`, async ({ request }) => {
      calls.push({ kind: 'pricing', body: (await request.json()) as Record<string, unknown> })
      return HttpResponse.json(orgQuote({ plan: { ...orgQuote().plan, notification_tier: null, custom_price_per_student: 7 } }))
    }),
  )
}

beforeEach(() => localStorage.setItem('token', 't'))

describe('OrganizationPricingModal', () => {
  it('shows the itemised quote and the notification plan selector', async () => {
    useApi()
    renderWithClient(<OrganizationPricingModal organization={org} onClose={noop} />)
    expect(await screen.findByText('Notifications: Standard')).toBeTruthy()
    expect(screen.getByTestId('quote-total').textContent).toContain('₹')
    const select = await screen.findByLabelText<HTMLSelectElement>('Notification plan')
    await waitFor(() => expect(select.value).toBe('standard'))
    expect([...select.options].map((o) => o.value)).toEqual(['none', 'standard'])
  })

  it('saves the plan and a special price through the subscription-pricing endpoint', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<OrganizationPricingModal organization={org} onClose={noop} />)
    const select = await screen.findByLabelText('Notification plan')
    await waitFor(() => expect((select as HTMLSelectElement).value).toBe('standard'))
    await user.selectOptions(select, 'none')
    await user.type(screen.getByLabelText('Special price per student (optional)'), '7')
    await user.click(screen.getByRole('button', { name: 'Save pricing' }))
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0]).toEqual({ kind: 'pricing', body: { notification_tier: null, custom_price_per_student: 7 } })
  })

  it('rejects a negative special price before sending', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<OrganizationPricingModal organization={org} onClose={noop} />)
    const price = await screen.findByLabelText('Special price per student (optional)')
    await user.type(price, '-3')
    expect((await screen.findByRole('alert')).textContent).toContain('Enter a price of 0 or more')
    expect((screen.getByRole<HTMLButtonElement>('button', { name: 'Save pricing' })).disabled).toBe(true)
  })

  it('has switches for notifications and its three channels, using the per-school override endpoint', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<OrganizationPricingModal organization={org} onClose={noop} />)
    const voice = await screen.findByRole('checkbox', { name: 'Voice calls' })
    expect((voice as HTMLInputElement).checked).toBe(true)
    await user.click(voice)
    await waitFor(() => expect(calls).toEqual([{ kind: 'feature', body: { notify_voice: false } }]))
    expect(screen.getByRole('checkbox', { name: 'WhatsApp' })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'SMS' })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Notifications' })).toBeTruthy()
  })

  it('disables the channel switches while Notifications is off', async () => {
    useApi(featureState({}, false))
    renderWithClient(<OrganizationPricingModal organization={org} onClose={noop} />)
    const wa = await screen.findByRole('checkbox', { name: 'WhatsApp' })
    expect((wa as HTMLInputElement).disabled).toBe(true)
    expect((screen.getByRole<HTMLInputElement>('checkbox', { name: 'Notifications' })).disabled).toBe(false)
  })

  it('offers reset on a custom override and closes from the labelled button', async () => {
    useApi(featureState({ transport: false }))
    const onClose = vi.fn()
    const user = userEvent.setup()
    renderWithClient(<OrganizationPricingModal organization={org} onClose={onClose} />)
    await screen.findByRole('checkbox', { name: 'Transport' })
    await user.click(screen.getByRole('button', { name: 'reset' }))
    await waitFor(() => expect(calls).toEqual([{ kind: 'feature', body: { transport: null } }]))
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Demo School' })).toBeTruthy()
  })
})
