import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SubscriptionsPage } from './SubscriptionsPage'
import { InvoicePage } from './InvoicePage'
import { InvoicesPage } from './InvoicesPage'
import { RevenuePage } from './RevenuePage'
import { UsagePage } from './UsagePage'
import { renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({
  subscriptions: vi.fn(), invoices: vi.fn(), invoice: vi.fn(), payInvoice: vi.fn(),
  revenue: vi.fn(), usageCost: vi.fn(), schools: vi.fn(),
}))
const me = vi.hoisted(() => ({ value: { data: { role: 'accounts', everything: false, capabilities: ['invoices.read', 'invoices.write'] } as unknown } }))
vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const INV = {
  id: 'i1', number: 'KSK/2026-27/0001', school: 'Sunrise', school_id: 's1', period: '2026-12', amount: '1000.00', tax: '180.00',
  total: '1180.00', status: 'pending', invoice_date: '2026-12-01', due_date: '2026-12-15', paid_date: null, overdue: false,
  payment_method: '', transaction_id: '', notes: '', gst_rate: '18',
  lines: [{ kind: 'base', label: 'Base plan', quantity: '1', unit_price: '1000', amount: '1000.00' }],
  gst: [{ label: 'CGST', amount: '90.00' }, { label: 'SGST', amount: '90.00' }],
}

describe('accounts screens', () => {
  beforeEach(() => vi.clearAllMocks())

  it('subscriptions: warns that billing is off and lists each school', async () => {
    api.subscriptions.mockResolvedValue({ billing_enforced: false, results: [{ id: 'a', school_id: 's1', school: 'Sunrise', plan: 'Standard', status: 'active', students: 10, monthly: '500.00', trial_end: null, end: '', custom_price: null, last_invoice: null }] })
    renderWithClient(<SubscriptionsPage />)
    expect(await screen.findByTestId('billing-off')).toBeTruthy()
    expect(screen.getAllByTestId('sub-row')).toHaveLength(1)
    expect(screen.getByTestId('sub-monthly').textContent).toMatch(/500/)
  })

  it('invoice: shows the lines, GST split and total, and records a payment', async () => {
    api.invoice.mockResolvedValue(INV)
    api.payInvoice.mockResolvedValue({ ...INV, status: 'paid' })
    const user = userEvent.setup()
    renderWithClient(<InvoicePage id="i1" />)
    expect((await screen.findByTestId('inv-gst-CGST')).textContent).toMatch(/90/)
    expect(screen.getByTestId('inv-total').textContent).toMatch(/1,180/)
    await user.click(screen.getByRole('button', { name: 'Record payment' }))
    await user.click(screen.getByRole('button', { name: 'Save payment' }))
    await waitFor(() => expect(api.payInvoice).toHaveBeenCalled())
    expect(api.payInvoice.mock.calls[0][0]).toBe('i1')
  })

  it('invoice: a role that may only read gets no payment or cancel buttons', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['invoices.read'] } }
    api.invoice.mockResolvedValue(INV)
    renderWithClient(<InvoicePage id="i1" />)
    await screen.findByTestId('inv-total')
    expect(screen.queryByRole('button', { name: 'Record payment' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancel invoice' })).toBeNull()
    me.value = { data: { role: 'accounts', everything: false, capabilities: ['invoices.read', 'invoices.write'] } }
  })

  it('invoices list: rows and empty state', async () => {
    api.invoices.mockResolvedValue({ count: 1, results: [INV] })
    const first = renderWithClient(<InvoicesPage />)
    const row = await screen.findByTestId('invoice-row')
    expect(within(row).getByText(/KSK\/2026-27\/0001/)).toBeTruthy()
    first.unmount()
    api.invoices.mockResolvedValue({ count: 0, results: [] })
    renderWithClient(<InvoicesPage />)
    expect(await screen.findByText('No invoices match.')).toBeTruthy()
  })

  it('revenue: totals and months', async () => {
    api.revenue.mockResolvedValue({
      year: '2026-27', months: [{ month: '2026-12', invoices: 2, amount: '2000.00', tax: '360.00', total: '2360.00' }],
      totals: { received: '2360.00', gst_collected: '360.00', outstanding: '100.00', overdue: '50.00', overdue_count: 1 },
    })
    renderWithClient(<RevenuePage />)
    expect((await screen.findByTestId('rv-received')).textContent).toMatch(/2,360/)
    expect(screen.getByTestId('rv-table')).toBeTruthy()
  })

  it('usage and cost: marks a school that costs more than it pays', async () => {
    api.usageCost.mockResolvedValue({ period: '2026-12', total_cost: '10.00', total_billed: '5.00', results: [
      { school: 'Loss School', school_id: 's1', messages: 40, cost: '10.00', billed: '5.00', margin: '-5.00', by_channel: {} }] })
    renderWithClient(<UsagePage />)
    expect((await screen.findByTestId('uc-margin')).className).toMatch(/red/)
    expect(screen.getAllByTestId('uc-row')).toHaveLength(1)
  })
})
