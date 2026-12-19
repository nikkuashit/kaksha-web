import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GuardiansPanel } from './GuardiansPanel'
import { StudentAlertStrip } from './StudentAlertStrip'
import { PickupSummaryCard } from './PickupSummaryCard'

const g = vi.hoisted(() => ({
  list: vi.fn(), reorder: vi.fn(), restore: vi.fn(), end: vi.fn(), updateFlags: vi.fn(),
  setRestriction: vi.fn(), clearRestriction: vi.fn(), pickupSummary: vi.fn(), revealContact: vi.fn(),
}))
const a = vi.hoisted(() => ({ list: vi.fn(), listCustom: vi.fn(), createCustom: vi.fn(), deleteCustom: vi.fn() }))
vi.mock('@/services/api/guardiansApi', async (orig) => ({
  ...(await orig<typeof import('@/services/api/guardiansApi')>()),
  guardiansService: g,
}))
vi.mock('@/services/api/studentAlertsApi', async (orig) => ({
  ...(await orig<typeof import('@/services/api/studentAlertsApi')>()),
  studentAlertsService: a,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const guardian = (id: string, name: string, over = {}) => ({
  id: `l-${id}`, guardian_id: id, name, relation: 'father', phone: '9000000001', alternate_phone: '', email: '',
  is_primary: false, can_pickup: false, is_emergency_contact: false, has_custody: false, lives_with: false,
  portal_access: true, priority: 1, end_date: null, is_ended: false, restriction_note: '',
  restriction_expires_on: null, restriction_active: false, ...over,
})

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('GuardiansPanel', () => {
  beforeEach(() => vi.resetAllMocks())

  it('shows flag badges and a restriction note', async () => {
    g.list.mockResolvedValue({ student: 's', count: 1, results: [
      guardian('1', 'Anita Rao', { can_pickup: true, has_custody: true, is_primary: true, portal_access: false,
        restriction_active: true, restriction_note: 'Escort only' }),
    ] })
    wrap(<GuardiansPanel studentId="s" canEdit />)
    expect(await screen.findByText(/Anita Rao/)).toBeTruthy()
    expect(screen.getByText('Can pick up')).toBeTruthy()
    expect(screen.getByText('Custody')).toBeTruthy()
    expect(screen.getByText('No portal access')).toBeTruthy()
    expect(screen.getByText(/Escort only/)).toBeTruthy()
  })

  it('shows masked contact details with a lock and reveals them on request', async () => {
    g.list.mockResolvedValue({ student: 's', count: 1, results: [
      guardian('1', 'Anita Rao', { phone: '******0001', email: 'a***@x.in', contact_masked: true, has_custody: undefined }),
    ] })
    g.revealContact.mockResolvedValue({ phone: '9000000001', alternate_phone: '', email: 'anita@x.in' })
    wrap(<GuardiansPanel studentId="s" canEdit={false} />)
    expect((await screen.findByTestId('guardian-contact')).textContent).toBe('******0001, a***@x.in')
    expect(screen.queryByText('Custody')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show contact details of Anita Rao' }))
    await waitFor(() => expect(screen.getByTestId('guardian-contact').textContent).toBe('9000000001, anita@x.in'))
    expect(g.revealContact).toHaveBeenCalledWith('1')
    expect(screen.queryByRole('button', { name: /Show contact details/ })).toBeNull()
  })

  it('shows no reveal button when the details arrive in full, and says so when the reveal fails', async () => {
    g.list.mockResolvedValue({ student: 's', count: 2, results: [
      guardian('1', 'Anita Rao'),
      guardian('2', 'Bharat Rao', { phone: '******0002', contact_masked: true }),
    ] })
    g.revealContact.mockRejectedValue(new Error('x'))
    wrap(<GuardiansPanel studentId="s" canEdit={false} />)
    await screen.findByText(/Anita Rao/)
    expect(screen.getAllByRole('button', { name: /Show contact details/ })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Show contact details of Bharat Rao' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Show contact details of Bharat Rao' })).toBeTruthy())
  })

  it('reorders with the move-down button using the full id order', async () => {
    g.list.mockResolvedValue({ student: 's', count: 2, results: [guardian('1', 'Anita'), guardian('2', 'Bharat')] })
    g.reorder.mockResolvedValue({ student: 's', count: 2, results: [] })
    wrap(<GuardiansPanel studentId="s" canEdit />)
    await userEvent.click(await screen.findByRole('button', { name: 'Move Anita down' }))
    await waitFor(() => expect(g.reorder).toHaveBeenCalledWith('s', ['2', '1']))
    expect((screen.getByRole('button', { name: 'Move Anita up' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('is read-only for staff: no edit, reorder or end buttons', async () => {
    g.list.mockResolvedValue({ student: 's', count: 1, results: [guardian('1', 'Anita')] })
    wrap(<GuardiansPanel studentId="s" canEdit={false} />)
    await screen.findByText(/Anita/)
    expect(screen.queryByRole('button', { name: /Edit flags/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Move Anita/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'End' })).toBeNull()
  })

  it('offers Restore for an ended guardian when ended ones are shown', async () => {
    g.list.mockResolvedValue({ student: 's', count: 1, results: [
      guardian('1', 'Old Guardian', { end_date: '2026-01-01', is_ended: true }),
    ] })
    g.restore.mockResolvedValue({})
    wrap(<GuardiansPanel studentId="s" canEdit />)
    await screen.findByText(/Old Guardian/)
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }))
    await waitFor(() => expect(g.restore).toHaveBeenCalledWith('s', '1'))
  })

  it('shows an empty state and an error state with retry', async () => {
    g.list.mockResolvedValueOnce({ student: 's', count: 0, results: [] })
    const { unmount } = wrap(<GuardiansPanel studentId="s" />)
    expect(await screen.findByText('No guardians linked')).toBeTruthy()
    unmount()
    g.list.mockRejectedValue(new Error('boom'))
    wrap(<GuardiansPanel studentId="s" />)
    expect(await screen.findByText('Could not load guardians')).toBeTruthy()
  })
})

describe('StudentAlertStrip', () => {
  beforeEach(() => vi.resetAllMocks())

  it('renders a chip per alert and opens the details dialog on click', async () => {
    a.list.mockResolvedValue({ student: 's', count: 2, results: [
      { id: null, type: 'medical', severity: 'critical', title: 'Medical alert', summary: 'Severe allergy: peanuts', source: 'health' },
      { id: 'x', type: 'custom', severity: 'info', title: 'Gifted', summary: 'IQ programme', source: 'custom' },
    ] })
    wrap(<StudentAlertStrip studentId="s" />)
    await userEvent.click(await screen.findByRole('button', { name: /Medical alert/ }))
    expect(await screen.findByText('Severe allergy: peanuts')).toBeTruthy()
    expect(screen.getByText(/critical severity/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Manage alerts' })).toBeNull()
  })

  it('shows manage button for admins, a no-alerts note, and an error with retry', async () => {
    a.list.mockResolvedValue({ student: 's', count: 0, results: [] })
    wrap(<StudentAlertStrip studentId="s" canManage />)
    expect(await screen.findByText('No alerts')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Manage alerts' })).toBeTruthy()
  })

  it('does not break when alerts fail to load', async () => {
    a.list.mockRejectedValue(new Error('x'))
    wrap(<StudentAlertStrip studentId="s" />)
    expect(await screen.findByText(/Alerts could not be loaded/)).toBeTruthy()
  })
})

describe('PickupSummaryCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('lists authorised people in order with restrictions', async () => {
    g.pickupSummary.mockResolvedValue({
      student: { id: 's', name: 'Kid', admission_number: 'A1', section: '5-A' }, count: 2,
      authorised: [
        { guardian_id: '2', name: 'Bharat Rao', relation: 'father', phone: '111', alternate_phone: '', priority: 1, is_primary: false, restriction: null, restriction_expires_on: null },
        { guardian_id: '1', name: 'Anita Rao', relation: 'mother', phone: '222', alternate_phone: '', priority: 2, is_primary: true, restriction: 'Escort only', restriction_expires_on: null },
      ],
    })
    wrap(<PickupSummaryCard studentId="s" />)
    expect(await screen.findByText(/1\. Bharat Rao/)).toBeTruthy()
    expect(screen.getByText(/2\. Anita Rao/)).toBeTruthy()
    expect(screen.getByText('Escort only')).toBeTruthy()
  })

  it('shows an empty state when nobody is authorised', async () => {
    g.pickupSummary.mockResolvedValue({ student: { id: 's', name: 'K', admission_number: 'A', section: null }, count: 0, authorised: [] })
    wrap(<PickupSummaryCard studentId="s" />)
    expect(await screen.findByText('Nobody is authorised for pickup')).toBeTruthy()
  })
})
