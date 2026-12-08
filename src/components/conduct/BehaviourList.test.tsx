import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { BehaviourList } from './BehaviourList'
import { BehaviourEntryForm } from './BehaviourEntryForm'
import { conductApi, type BehaviourEntry } from '@/services/api/conductApi'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const entry = (over: Partial<BehaviourEntry> = {}): BehaviourEntry => ({
  id: 'e1', student: 's1', student_name: 'Asha Rao', entry_type: 'discipline', entry_type_display: 'Discipline',
  severity: 'medium', occurred_on: '2026-01-05', title: 'Fight at lunch', description: 'Pushed a classmate',
  follow_up: '', follow_up_date: null, follow_up_done: false, visible_to_parents: false,
  author_name: 'Mr Das', can_edit: true, created_at: '', updated_at: '', ...over,
})

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('BehaviourList', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows private notes only to privileged viewers and marks private vs shared', async () => {
    vi.spyOn(conductApi, 'list').mockResolvedValue([
      entry({ private_notes: 'SECRET-COUNSEL' }),
      entry({ id: 'e2', title: 'Won quiz', entry_type: 'achievement', severity: '', visible_to_parents: true }),
    ])
    wrap(<BehaviourList filters={{}} privileged showStudent />)
    expect(await screen.findByText(/SECRET-COUNSEL/)).toBeTruthy()
    expect(screen.getByText('Private')).toBeTruthy()
    expect(screen.getByText('Shared with parents')).toBeTruthy()
  })

  it('does not render private notes for a non-privileged viewer even if present', async () => {
    vi.spyOn(conductApi, 'list').mockResolvedValue([entry({ private_notes: 'SECRET-COUNSEL' })])
    wrap(<BehaviourList filters={{}} privileged={false} />)
    expect(await screen.findByText('Fight at lunch')).toBeTruthy()
    expect(screen.queryByText(/SECRET-COUNSEL/)).toBeNull()
  })

  it('hides edit and delete when the entry is not editable', async () => {
    vi.spyOn(conductApi, 'list').mockResolvedValue([entry({ can_edit: false })])
    wrap(<BehaviourList filters={{}} privileged={false} />)
    await screen.findByText('Fight at lunch')
    expect(screen.queryByRole('button', { name: /Delete Fight/ })).toBeNull()
  })

  it('shows the empty state', async () => {
    vi.spyOn(conductApi, 'list').mockResolvedValue([])
    wrap(<BehaviourList filters={{}} privileged />)
    expect(await screen.findByText('No entries yet.')).toBeTruthy()
  })
})

describe('BehaviourEntryForm', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('teachers get no counsellor type and no private notes field', () => {
    wrap(<BehaviourEntryForm studentId="s1" privileged={false} onDone={vi.fn()} />)
    const options = Array.from(screen.getByLabelText('Type').querySelectorAll('option')).map((o) => o.value)
    expect(options).not.toContain('counsellor')
    expect(screen.queryByLabelText(/Private notes/)).toBeNull()
  })

  it('counsellors see every type and the private notes field, and submit it', async () => {
    const create = vi.spyOn(conductApi, 'create').mockResolvedValue(entry())
    const done = vi.fn()
    wrap(<BehaviourEntryForm studentId="s1" privileged onDone={done} />)
    const options = Array.from(screen.getByLabelText('Type').querySelectorAll('option')).map((o) => o.value)
    expect(options).toContain('counsellor')
    await userEvent.type(screen.getByLabelText('Title'), 'Session 1')
    await userEvent.type(screen.getByLabelText(/Private notes/), 'worried')
    await userEvent.click(screen.getByRole('button', { name: 'Save entry' }))
    await waitFor(() => expect(create).toHaveBeenCalled())
    const body = create.mock.calls[0][0]
    expect(body.student).toBe('s1')
    expect(body.private_notes).toBe('worried')
    expect(body.visible_to_parents).toBe(false)
    await waitFor(() => expect(done).toHaveBeenCalled())
  })

  it('requires a title and calls nothing without one', async () => {
    const create = vi.spyOn(conductApi, 'create')
    wrap(<BehaviourEntryForm studentId="s1" privileged onDone={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save entry' }))
    expect(create).not.toHaveBeenCalled()
  })
})
