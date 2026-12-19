import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SupportPage } from './SupportPage'
import type { SupportTicket } from '../../services/api/supportApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ list: vi.fn(), get: vi.fn(), create: vi.fn(), reply: vi.fn() }))
vi.mock('../../services/api/supportApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/supportApi')>()
  return { ...actual, supportApi: api }
})

const T: SupportTicket = {
  id: 3, number: 'T-00003', subject: 'Fee total is wrong', category: 'bug', status: 'pending',
  created_at: '2026-12-18T10:00:00Z', updated_at: '2026-12-18T11:00:00Z',
  messages: [
    { id: 1, kind: 'school', author: 'Asha Verma', body: 'The total is off.', created_at: '2026-12-18T10:00:00Z' },
    { id: 2, kind: 'staff', author: 'Kaksha support', body: 'Please send a screenshot.', created_at: '2026-12-18T11:00:00Z' },
  ],
}

describe('SupportPage (school side)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.list.mockResolvedValue([T])
    api.get.mockResolvedValue(T)
  })

  it('lists the school\'s requests with their state', async () => {
    renderWithClient(<SupportPage />)
    const row = await screen.findByTestId('sp-row')
    expect(row.textContent).toMatch(/T-00003 · Fee total is wrong/)
    expect(row.textContent).toMatch(/Waiting for your reply/)
  })

  it('says when there is nothing yet, and when loading fails', async () => {
    api.list.mockResolvedValue([])
    const first = renderWithClient(<SupportPage />)
    expect(await screen.findByText('You have not asked anything yet.')).toBeTruthy()
    first.unmount()
    api.list.mockRejectedValue(new Error('x'))
    renderWithClient(<SupportPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load your requests/)
  })

  it('opens a request, shows who said what, and sends a reply', async () => {
    api.reply.mockResolvedValue(T)
    const user = userEvent.setup()
    renderWithClient(<SupportPage />)
    await user.click(await screen.findByTestId('sp-row'))
    expect(within(await screen.findByTestId('sp-msg-staff')).getByText('Please send a screenshot.')).toBeTruthy()
    expect(screen.getByTestId('sp-msg-staff').textContent).toMatch(/Kaksha support/)
    expect(screen.getByTestId('sp-msg-school').textContent).toMatch(/You/)
    await user.type(screen.getByLabelText('Your reply'), 'Here it is.')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith(3, 'Here it is.'))
  })

  it('offers no reply box on a closed request', async () => {
    api.get.mockResolvedValue({ ...T, status: 'closed' })
    const user = userEvent.setup()
    renderWithClient(<SupportPage />)
    await user.click(await screen.findByTestId('sp-row'))
    expect(await screen.findByText('This request is closed. Please open a new one.')).toBeTruthy()
    expect(screen.queryByLabelText('Your reply')).toBeNull()
  })

  it('creates a new request and then shows it', async () => {
    api.create.mockResolvedValue({ ...T, id: 9, number: 'T-00009', subject: 'Help' })
    api.get.mockResolvedValue({ ...T, id: 9, number: 'T-00009', subject: 'Help' })
    const user = userEvent.setup()
    renderWithClient(<SupportPage />)
    await user.click(await screen.findByRole('button', { name: 'New request' }))
    const send = screen.getByRole('button', { name: 'Send request' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    await user.type(screen.getByLabelText('Short title'), '  Help  ')
    await user.selectOptions(screen.getByLabelText('What is it about?'), 'billing')
    await user.type(screen.getByLabelText('Tell us what you need'), 'Please check my invoice.')
    await user.click(send)
    await waitFor(() => expect(api.create).toHaveBeenCalledWith({ subject: 'Help', body: 'Please check my invoice.', category: 'billing' }))
    expect(await screen.findByRole('heading', { name: 'T-00009 · Help' })).toBeTruthy()
  })

  it('shows the server reason when a request is refused', async () => {
    api.create.mockRejectedValue(apiError(429, { detail: 'You already have many open requests. Please wait for answers to those first.' }))
    const user = userEvent.setup()
    renderWithClient(<SupportPage />)
    await user.click(await screen.findByRole('button', { name: 'New request' }))
    await user.type(screen.getByLabelText('Short title'), 'x')
    await user.type(screen.getByLabelText('Tell us what you need'), 'y')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/many open requests/)
  })
})
