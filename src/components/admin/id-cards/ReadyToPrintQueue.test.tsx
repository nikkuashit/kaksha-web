import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { ReadyToPrintQueue } from './ReadyToPrintQueue'

const svc = vi.hoisted(() => ({
  listCards: vi.fn(),
  downloadCards: vi.fn(),
  reissue: vi.fn(),
  revoke: vi.fn(),
}))
vi.mock('../../../services/api/idCardsApi', () => ({ idCardsService: svc }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const card = {
  id: 'c1', student: 's1', student_name: 'Asha Rao', admission_number: 'A1',
  card_number: 'KAK-2026-0001', status: 'ready_to_print' as const,
  issued_at: '2026-12-01T00:00:00Z', printed_at: null, printed_by_name: null,
  print_count: 0, section_name: '5A',
}

function renderQueue() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReadyToPrintQueue />
    </QueryClientProvider>
  )
}

describe('ReadyToPrintQueue', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
  })

  it('shows the empty state', async () => {
    svc.listCards.mockResolvedValue([])
    renderQueue()
    expect(await screen.findByText('No cards waiting to be printed')).toBeTruthy()
  })

  it('shows an error state with retry', async () => {
    svc.listCards.mockRejectedValueOnce(new Error('x')).mockResolvedValue([card])
    const user = userEvent.setup()
    renderQueue()
    expect(await screen.findByText('Could not load ID cards')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText('KAK-2026-0001')).toBeTruthy()
  })

  it('prints selected cards after confirmation', async () => {
    svc.listCards.mockResolvedValue([card])
    svc.downloadCards.mockResolvedValue(new Blob(['x']))
    const user = userEvent.setup()
    renderQueue()
    await user.click(await screen.findByLabelText('Select Asha Rao'))
    await user.click(screen.getByRole('button', { name: /print selected \(1\)/i }))
    await user.click(await screen.findByRole('button', { name: 'Download and mark printed' }))
    await waitFor(() => expect(svc.downloadCards).toHaveBeenCalledWith(['c1'], true))
  })

  it('a draft download is stamped and does not mark the cards printed', async () => {
    svc.listCards.mockResolvedValue([card])
    svc.downloadCards.mockResolvedValue(new Blob(['x']))
    const user = userEvent.setup()
    renderQueue()
    await user.click(await screen.findByLabelText('Select Asha Rao'))
    await user.click(screen.getByLabelText(/Mark as draft/))
    await user.click(screen.getByRole('button', { name: /print selected \(1\)/i }))
    await user.click(await screen.findByRole('button', { name: 'Download draft' }))
    await waitFor(() => expect(svc.downloadCards).toHaveBeenCalledWith(['c1'], false, { enabled: true, text: 'DRAFT' }))
  })

  it('revokes only after confirmation', async () => {
    svc.listCards.mockResolvedValue([card])
    svc.revoke.mockResolvedValue(card)
    const user = userEvent.setup()
    renderQueue()
    await user.click(await screen.findByRole('button', { name: /revoke/i }))
    expect(svc.revoke).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await waitFor(() => expect(svc.revoke).toHaveBeenCalledWith('c1'))
  })
})
