import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LeadsPage } from './LeadsPage'
import type { Lead } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ leads: vi.fn(), createLead: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: { role: 'sales', everything: false, capabilities: ['leads.read', 'leads.write'] } as unknown } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: 4, school_name: 'Sunrise Public School', contact_name: 'Asha Verma', phone: '+919876543210', email: '', city: 'Raipur',
  students_estimate: 450, source: 'website', status: 'new', owner: null, follow_up_on: null, follow_up_due: false, lost_reason: '',
  school_id: null, created_at: '2026-12-18T10:00:00Z', last_contacted_at: null, ...over,
})

describe('LeadsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.leads.mockResolvedValue({ count: 1, next: null, previous: null, results: [lead()] })
  })

  it('lists open leads first, with contact, stage and owner, each linking to its page', async () => {
    renderWithClient(<LeadsPage />)
    const li = await screen.findByTestId('lead-row')
    expect(api.leads).toHaveBeenCalledWith({ status: 'open', page: 1 })
    expect(li.textContent).toMatch(/Sunrise Public School/)
    expect(li.textContent).toMatch(/Asha Verma · \+919876543210 · Raipur/)
    expect(li.textContent).toMatch(/New/)
    expect(li.textContent).toMatch(/Nobody yet/)
    expect((within(li).getByRole('link') as HTMLAnchorElement).getAttribute('href')).toBe('/platform/leads/4')
  })

  it('flags a follow-up that is due', async () => {
    api.leads.mockResolvedValue({ count: 1, next: null, previous: null, results: [lead({ follow_up_due: true, follow_up_on: '2026-12-01' })] })
    renderWithClient(<LeadsPage />)
    expect(within(await screen.findByTestId('lead-row')).getByText('Follow-up due')).toBeTruthy()
  })

  it('sends the filters', async () => {
    const user = userEvent.setup()
    renderWithClient(<LeadsPage />)
    await screen.findByTestId('lead-row')
    await user.selectOptions(screen.getByLabelText('Owner'), 'me')
    await waitFor(() => expect(api.leads).toHaveBeenLastCalledWith({ status: 'open', owner: 'me', page: 1 }))
    await user.click(screen.getByLabelText('Follow-up due'))
    await waitFor(() => expect(api.leads).toHaveBeenLastCalledWith(expect.objectContaining({ due: '1' })))
    await user.selectOptions(screen.getByLabelText('Stage'), 'lost')
    await waitFor(() => expect(api.leads).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'lost' })))
  })

  it('adds a lead by hand, with the server\'s reason when refused', async () => {
    api.createLead.mockRejectedValueOnce(apiError(400, { phone: ['Enter a valid 10-digit Indian mobile number.'] })).mockResolvedValue({ ...lead(), activities: [] })
    const user = userEvent.setup()
    renderWithClient(<LeadsPage />)
    await user.click(await screen.findByRole('button', { name: 'Add a lead' }))
    const save = screen.getByRole('button', { name: 'Save lead' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    await user.type(screen.getByLabelText('School name'), 'Moonlight')
    await user.type(screen.getByLabelText('Mobile number'), '12')
    await user.click(save)
    expect((await screen.findByRole('alert')).textContent).toMatch(/valid 10-digit/)
    await user.clear(screen.getByLabelText('Mobile number'))
    await user.type(screen.getByLabelText('Mobile number'), '9876543210')
    await user.click(save)
    await waitFor(() => expect(api.createLead).toHaveBeenLastCalledWith(expect.objectContaining({ school_name: 'Moonlight', phone: '9876543210', source: 'call' })))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save lead' })).toBeNull())
  })

  it('hides "Add a lead" from a role that may only read, and shows empty and error states', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['leads.read'] } }
    api.leads.mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    const first = renderWithClient(<LeadsPage />)
    expect(await screen.findByText('No leads match.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add a lead' })).toBeNull()
    first.unmount()
    api.leads.mockRejectedValue(new Error('x'))
    renderWithClient(<LeadsPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the leads/)
  })

  it('warns on a website lead whose team alert was not sent, and stays quiet otherwise', async () => {
    api.leads.mockResolvedValue({ count: 3, next: null, previous: null, results: [
      lead({ id: 1, alert: 'sent' }), lead({ id: 2, alert: 'failed' }), lead({ id: 3, alert: 'off' }),
    ] })
    renderWithClient(<LeadsPage />)
    const rows = await screen.findAllByTestId('lead-row')
    expect(within(rows[0]!).queryByTestId('lead-alert')).toBeNull()
    expect(within(rows[1]!).getByTestId('lead-alert')).toHaveTextContent('Alert email failed')
    expect(within(rows[2]!).getByTestId('lead-alert')).toHaveTextContent('No alert email set')
  })
})

