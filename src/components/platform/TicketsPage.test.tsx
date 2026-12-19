import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TicketsPage } from './TicketsPage'
import type { TicketRow } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)

const api = vi.hoisted(() => ({ tickets: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, tickets: api.tickets } }
})

const row = (over: Partial<TicketRow> = {}): TicketRow => ({
  id: 7, number: 'T-00007', subject: 'Fee total is wrong', category: 'bug', priority: 'urgent', status: 'open',
  school: 'Sunrise Public School', school_id: 's1', requester: 'Asha Verma', assignee: null,
  created_at: '2026-12-18T10:00:00Z', updated_at: '2026-12-18T11:00:00Z', due_at: '2026-12-18T14:00:00Z', first_response_at: null, overdue: false, ...over,
})

describe('TicketsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.tickets.mockResolvedValue({ count: 1, next: null, previous: null, results: [row()] })
  })

  it('starts with the open and waiting tickets and shows number, school, priority, status and owner', async () => {
    renderWithClient(<TicketsPage />)
    const li = await screen.findByTestId('ticket-row')
    expect(api.tickets).toHaveBeenCalledWith({ status: 'active', page: 1 })
    expect(li.textContent).toMatch(/T-00007 · Fee total is wrong/)
    expect(li.textContent).toMatch(/Sunrise Public School · Asha Verma/)
    expect(li.textContent).toMatch(/Urgent/)
    expect(li.textContent).toMatch(/Unassigned/)
    expect((within(li).getByRole('link') as HTMLAnchorElement).getAttribute('href')).toBe('/platform/tickets/7')
    expect(within(li).queryByText('Overdue')).toBeNull()
  })

  it('flags an overdue ticket', async () => {
    api.tickets.mockResolvedValue({ count: 1, next: null, previous: null, results: [row({ overdue: true, assignee: 'sue' })] })
    renderWithClient(<TicketsPage />)
    const li = await screen.findByTestId('ticket-row')
    expect(within(li).getByText('Overdue')).toBeTruthy()
    expect(li.textContent).toMatch(/sue/)
  })

  it('sends the filters to the API', async () => {
    const user = userEvent.setup()
    renderWithClient(<TicketsPage />)
    await screen.findByTestId('ticket-row')
    await user.selectOptions(screen.getByLabelText('Priority'), 'high')
    await waitFor(() => expect(api.tickets).toHaveBeenLastCalledWith({ status: 'active', priority: 'high', page: 1 }))
    await user.selectOptions(screen.getByLabelText('Assigned to'), 'me')
    await waitFor(() => expect(api.tickets).toHaveBeenLastCalledWith(expect.objectContaining({ assignee: 'me', priority: 'high' })))
    await user.selectOptions(screen.getByLabelText('Status'), 'solved')
    await waitFor(() => expect(api.tickets).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'solved' })))
  })

  it('says so when empty or failing', async () => {
    api.tickets.mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    const first = renderWithClient(<TicketsPage />)
    expect(await screen.findByText('No tickets match.')).toBeTruthy()
    first.unmount()
    api.tickets.mockRejectedValue(new Error('x'))
    renderWithClient(<TicketsPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the tickets/)
  })
})
