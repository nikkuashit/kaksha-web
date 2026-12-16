import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { PricingAdminPage } from './PricingAdminPage'
import { API, CONFIG, MODULES, TIERS, quoteFor, renderWithClient } from './pricingTestData'

const patches: { url: string; body: Record<string, unknown> }[] = []
let requests: string[] = []

function useApi() {
  patches.length = 0
  requests = []
  server.use(
    http.get(`${API}/tenants/pricing/config/`, () => { requests.push('config'); return HttpResponse.json(CONFIG) }),
    http.get(`${API}/tenants/pricing/modules/`, () => HttpResponse.json(MODULES)),
    http.get(`${API}/tenants/pricing/notification-tiers/`, () => HttpResponse.json(TIERS)),
    http.post(`${API}/tenants/pricing/preview/`, () => HttpResponse.json(quoteFor(100))),
    http.patch(`${API}/tenants/pricing/config/`, async ({ request }) => {
      patches.push({ url: 'config', body: (await request.json()) as Record<string, unknown> })
      return HttpResponse.json(CONFIG)
    }),
    http.patch(`${API}/tenants/pricing/modules/:id/`, async ({ request, params }) => {
      patches.push({ url: `module:${String(params.id)}`, body: (await request.json()) as Record<string, unknown> })
      return HttpResponse.json(MODULES[0])
    }),
    http.patch(`${API}/tenants/pricing/notification-tiers/:id/`, async ({ request, params }) => {
      patches.push({ url: `tier:${String(params.id)}`, body: (await request.json()) as Record<string, unknown> })
      return HttpResponse.json(TIERS[1])
    }),
  )
}

beforeEach(() => localStorage.setItem('token', 't'))

describe('PricingAdminPage (super admin)', () => {
  it('loads the base price, GST in percent, module prices and tiers into editable fields', async () => {
    useApi()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const base = await screen.findByLabelText<HTMLInputElement>('Base price per student per month')
    expect(base.value).toBe('10')
    expect((screen.getByLabelText<HTMLInputElement>('GST rate (%)')).value).toBe('18')
    expect((screen.getByLabelText<HTMLInputElement>('GST cap per school per month')).value).toBe('50')
    expect((screen.getByLabelText<HTMLInputElement>('Transport: Price per student per month')).value).toBe('2')
    expect((screen.getByLabelText<HTMLInputElement>('Standard: Extra WhatsApp message')).value).toBe('0.35')
    expect(screen.getAllByRole('note')[0].textContent).toContain('Billing is not active yet')
  })

  it('shows a validation message and blocks saving a negative or too-high value', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const base = await screen.findByLabelText('Base price per student per month')
    await user.clear(base)
    await user.type(base, '-5')
    expect(await screen.findByText('Cannot be negative.')).toBeTruthy()
    const saves = screen.getAllByRole<HTMLButtonElement>('button', { name: 'Save changes' })
    expect(saves[0].disabled).toBe(true)
    const gst = screen.getByLabelText('GST rate (%)')
    await user.clear(gst)
    await user.type(gst, '80')
    expect(await screen.findByText('Enter a percentage from 0 to 50.')).toBeTruthy()
  })

  it('asks for confirmation before saving config, sends GST as a fraction, and can be cancelled', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const base = await screen.findByLabelText('Base price per student per month')
    await user.clear(base)
    await user.type(base, '12.5')
    const saves = screen.getAllByRole('button', { name: 'Save changes' })
    await user.click(saves[0])
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Save these prices?')).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(patches).toHaveLength(0)

    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0])
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Yes, save' }))
    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0].body).toEqual({
      base_price_per_student_month: 12.5, gst_rate: 0.18, gst_cap: 50, minimum_monthly: 0,
      annual_discount_percent: 0, rounding: 'none',
    })
  })

  it('sends only the changed module rows', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const price = await screen.findByLabelText('Transport: Price per student per month')
    await user.clear(price)
    await user.type(price, '2.5')
    const saves = screen.getAllByRole('button', { name: 'Save changes' })
    await user.click(saves[1])
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Yes, save' }))
    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0].url).toBe('module:m1')
    expect(patches[0].body).toMatchObject({ price_per_student_month: 2.5, active: true, is_core: false })
  })

  it('edits a notification plan allowance and rate', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const rate = await screen.findByLabelText('Standard: Extra SMS')
    await user.clear(rate)
    await user.type(rate, '0.3')
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[2])
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Yes, save' }))
    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0].url).toBe('tier:t-standard')
    expect(patches[0].body.sms_overage_rate).toBe(0.3)
    expect(patches[0].body.whatsapp_included_per_student).toBe(3)
  })

  it('keeps the "none" plan always offered and validates a new plan code', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const none = await screen.findByLabelText('No notifications add-on: Offered')
    expect((none as HTMLInputElement).disabled).toBe(true)
    await user.type(screen.getByLabelText('Code (letters, numbers, hyphens)'), 'Bad Code')
    expect(await screen.findByText('Use lowercase letters, numbers and hyphens.')).toBeTruthy()
    expect((screen.getByRole<HTMLButtonElement>('button', { name: 'Add plan' })).disabled).toBe(true)
  })

  it('renders the live preview calculator from the API quote', async () => {
    useApi()
    renderWithClient(<PricingAdminPage readOnly={false} />)
    expect(await screen.findByRole('heading', { name: 'Try it: price calculator' })).toBeTruthy()
    await waitFor(() => expect(screen.getAllByTestId('quote-total').length).toBeGreaterThan(0))
    expect(screen.getAllByTestId('quote-total')[0].textContent).toBe('₹1,050.00')
  })
})

describe('PricingAdminPage (not a super admin)', () => {
  it('shows only a notice, no fields, and makes no price requests', async () => {
    useApi()
    renderWithClient(<PricingAdminPage readOnly />)
    expect(screen.getByRole('note').textContent).toBe('Only a platform administrator can view or change prices.')
    expect(screen.queryByLabelText('Base price per student per month')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull()
    await new Promise((r) => setTimeout(r, 50))
    expect(requests).toEqual([])
  })
})

describe('PricingAdminPage errors', () => {
  it('shows a retryable error when the prices cannot be loaded', async () => {
    useApi()
    server.use(http.get(`${API}/tenants/pricing/config/`, () => HttpResponse.json({}, { status: 500 })))
    renderWithClient(<PricingAdminPage readOnly={false} />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('We could not load the pricing settings.')
  })
})
