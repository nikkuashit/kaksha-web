import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LeadPage } from './LeadPage'
import type { LeadDetail } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ lead: vi.fn(), updateLead: vi.fn(), addLeadActivity: vi.fn(), assignees: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: { role: 'sales', everything: false, capabilities: ['leads.read', 'leads.write'] } as unknown } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const LEAD: LeadDetail = {
  id: 4, school_name: 'Sunrise Public School', contact_name: 'Asha Verma', phone: '+919876543210', email: 'a@s.in', city: 'Raipur',
  students_estimate: 450, source: 'website', status: 'contacted', owner: null, follow_up_on: null, follow_up_due: false, lost_reason: '',
  school_id: null, created_at: '2026-12-18T10:00:00Z', last_contacted_at: null,
  activities: [{ id: 1, kind: 'web', author: 'Website', body: 'Please call after 4 pm.', created_at: '2026-12-18T10:00:00Z' }],
}

describe('LeadPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    me.value = { data: { role: 'sales', everything: false, capabilities: ['leads.read', 'leads.write'] } }
    api.lead.mockResolvedValue(LEAD)
    api.assignees.mockResolvedValue({ results: [{ username: 'sal', name: 'Sal Mehta', role: 'sales' }] })
  })

  it('shows the contact details and what has happened so far', async () => {
    renderWithClient(<LeadPage id="4" />)
    expect(await screen.findByRole('heading', { name: 'Sunrise Public School' })).toBeTruthy()
    expect(screen.getByText(/Asha Verma · \+919876543210 · a@s.in · Raipur/)).toBeTruthy()
    expect(screen.getByTestId('act-web').textContent).toMatch(/Website form.*Please call after 4 pm\./)
  })

  it('changes the stage, the owner and the next follow-up', async () => {
    api.updateLead.mockResolvedValue(LEAD)
    const user = userEvent.setup()
    renderWithClient(<LeadPage id="4" />)
    await user.selectOptions(await screen.findByLabelText('Stage'), 'demo_booked')
    await waitFor(() => expect(api.updateLead).toHaveBeenCalledWith(4, { status: 'demo_booked' }))
    await user.selectOptions(screen.getByLabelText('Owner'), 'sal')
    await waitFor(() => expect(api.updateLead).toHaveBeenLastCalledWith(4, { owner: 'sal' }))
    await user.type(screen.getByLabelText('Next follow-up'), '2026-12-30')
    await waitFor(() => expect(api.updateLead).toHaveBeenLastCalledWith(4, { follow_up_on: '2026-12-30' }))
  })

  it('will not mark a lead lost without a reason, and sends the reason with it', async () => {
    api.updateLead.mockResolvedValue({ ...LEAD, status: 'lost', lost_reason: 'Too expensive' })
    const user = userEvent.setup()
    renderWithClient(<LeadPage id="4" />)
    await user.selectOptions(await screen.findByLabelText('Stage'), 'lost')
    expect(api.updateLead).not.toHaveBeenCalled()
    const mark = screen.getByRole('button', { name: 'Mark as lost' }) as HTMLButtonElement
    expect(mark.disabled).toBe(true)
    await user.type(screen.getByLabelText('Why was this lead lost?'), 'Too expensive')
    await user.click(mark)
    await waitFor(() => expect(api.updateLead).toHaveBeenCalledWith(4, { status: 'lost', lost_reason: 'Too expensive' }))
  })

  it('records a call, an email or a note', async () => {
    api.addLeadActivity.mockResolvedValue(LEAD)
    const user = userEvent.setup()
    renderWithClient(<LeadPage id="4" />)
    await screen.findByTestId('act-web')
    const save = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    await user.type(screen.getByPlaceholderText('What happened?'), 'Spoke to the principal; wants a demo.')
    await user.click(save)
    await waitFor(() => expect(api.addLeadActivity).toHaveBeenCalledWith(4, 'call', 'Spoke to the principal; wants a demo.'))
    await user.click(screen.getByRole('radio', { name: 'Note' }))
    await user.type(screen.getByPlaceholderText('What happened?'), 'x')
    await user.click(save)
    await waitFor(() => expect(api.addLeadActivity).toHaveBeenLastCalledWith(4, 'note', 'x'))
  })

  it('is read-only for a role that may only look', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['leads.read'] } }
    renderWithClient(<LeadPage id="4" />)
    expect((await screen.findByLabelText('Stage') as HTMLSelectElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('says so when the lead cannot be loaded', async () => {
    api.lead.mockRejectedValue(new Error('x'))
    renderWithClient(<LeadPage id="9" />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the leads/)
  })
})
