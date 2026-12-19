import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TicketPage } from './TicketPage'
import type { TicketDetail } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({ ticket: vi.fn(), updateTicket: vi.fn(), addTicketMessage: vi.fn(), assignees: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: undefined as unknown } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const TICKET: TicketDetail = {
  id: 7, number: 'T-00007', subject: 'Fee total is wrong', category: 'bug', priority: 'normal', status: 'open',
  school: 'Sunrise Public School', school_id: 's1', requester: 'Asha Verma', requester_email: 'asha@k.in', assignee: null,
  created_at: '2026-12-18T10:00:00Z', updated_at: '2026-12-18T11:00:00Z', due_at: null, first_response_at: null, overdue: false,
  messages: [
    { id: 1, kind: 'school', author: 'Asha Verma', body: 'The class 5 total is off by 200.', created_at: '2026-12-18T10:00:00Z' },
    { id: 2, kind: 'note', author: 'Sue', body: 'Probably the rounding bug.', created_at: '2026-12-18T10:30:00Z' },
  ],
}
const SUPPORT = { data: { role: 'support', everything: false, capabilities: ['tickets.read', 'tickets.write'] } }

describe('TicketPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    me.value = SUPPORT
    api.ticket.mockResolvedValue(TICKET)
    api.assignees.mockResolvedValue({ results: [{ username: 'sue', name: 'Sue Rao', role: 'support' }, { username: 'boss', name: 'Asha Owner', role: 'owner' }] })
  })

  it('shows the whole conversation, with internal notes marked as such', async () => {
    renderWithClient(<TicketPage id="7" />)
    expect(await screen.findByRole('heading', { name: 'T-00007 · Fee total is wrong' })).toBeTruthy()
    expect(within(screen.getByTestId('msg-school')).getByText('The class 5 total is off by 200.')).toBeTruthy()
    expect(screen.getByTestId('msg-note').textContent).toMatch(/Internal note by Sue/)
  })

  it('shows an overdue warning', async () => {
    api.ticket.mockResolvedValue({ ...TICKET, overdue: true })
    renderWithClient(<TicketPage id="7" />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/waited longer than its first-answer time/)
  })

  it('changes status, priority and owner', async () => {
    api.updateTicket.mockResolvedValue({ ...TICKET, status: 'pending' })
    const user = userEvent.setup()
    renderWithClient(<TicketPage id="7" />)
    await user.selectOptions(await screen.findByLabelText('Status'), 'pending')
    await waitFor(() => expect(api.updateTicket).toHaveBeenCalledWith(7, { status: 'pending' }))
    await user.selectOptions(screen.getByLabelText('Priority'), 'urgent')
    await waitFor(() => expect(api.updateTicket).toHaveBeenLastCalledWith(7, { priority: 'urgent' }))
    await user.selectOptions(screen.getByLabelText('Assigned to'), 'sue')
    await waitFor(() => expect(api.updateTicket).toHaveBeenLastCalledWith(7, { assignee: 'sue' }))
  })

  it('sends a reply to the school, and a note that stays inside', async () => {
    api.addTicketMessage.mockResolvedValue({ ...TICKET })
    const user = userEvent.setup()
    renderWithClient(<TicketPage id="7" />)
    await screen.findByTestId('msg-school')
    const send = screen.getByRole('button', { name: 'Send reply' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)                                                       // nothing typed yet
    await user.type(screen.getByRole('textbox', { name: 'Reply to the school' }), 'Fixed, please check.')
    await user.click(send)
    await waitFor(() => expect(api.addTicketMessage).toHaveBeenCalledWith(7, 'Fixed, please check.', 'reply'))
    await user.click(screen.getByRole('radio', { name: /Internal note/ }))
    await user.type(screen.getByRole('textbox', { name: /Internal note/ }), 'ask Ravi')
    await user.click(screen.getByRole('button', { name: 'Save note' }))
    await waitFor(() => expect(api.addTicketMessage).toHaveBeenLastCalledWith(7, 'ask Ravi', 'note'))
  })

  it('shows the server reason when sending fails', async () => {
    api.addTicketMessage.mockRejectedValue(apiError(400, { body: ['Please keep it under 5000 characters.'] }))
    const user = userEvent.setup()
    renderWithClient(<TicketPage id="7" />)
    await user.type(await screen.findByRole('textbox', { name: 'Reply to the school' }), 'x')
    await user.click(screen.getByRole('button', { name: 'Send reply' }))
    expect((await screen.findAllByRole('alert'))[0].textContent).toMatch(/under 5000/)
  })

  it('is read-only for a role without the write right', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['tickets.read'] } }
    renderWithClient(<TicketPage id="7" />)
    expect((await screen.findByLabelText('Status') as HTMLSelectElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Send reply' })).toBeNull()
  })
})
