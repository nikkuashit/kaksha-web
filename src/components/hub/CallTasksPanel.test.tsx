import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { CallTasksPanel } from './CallTasksPanel'
import { MaskedPhone } from './MaskedPhone'
import { apiError, renderWithClient } from '../identity/identityTestUtils'
import { TASK_DONE, TASK_MINE, TASK_OPEN } from './hubTestData'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly, user: { pk: 7, role: 'school_admin' } }) }))
const api = vi.hoisted(() => ({
  listCallTasks: vi.fn(), claimCallTask: vi.fn(), completeCallTask: vi.fn(), reassignCallTask: vi.fn(), revealCallTask: vi.fn(),
}))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})
const users = vi.hoisted(() => ({ getUsers: vi.fn() }))
vi.mock('../../services/api/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/authService')>()
  return { ...actual, authService: { ...actual.authService, ...users } }
})

const cards = () => screen.getAllByTestId('call-task')

describe('MaskedPhone', () => {
  it('shows what the API sent (already masked) until Reveal, then asks for the real number and shows a tel: link', async () => {
    const reveal = vi.fn().mockResolvedValue('+91 98765 43210')
    renderWithClient(<MaskedPhone phone="******3210" reveal={reveal} name="Meera" relation="Mother" />)
    const user = userEvent.setup()
    expect(screen.getByTestId('phone-masked').textContent).toBe('******3210')
    expect(screen.queryByTestId('phone-link')).toBeNull()
    expect(reveal).not.toHaveBeenCalled()
    expect(document.body.textContent).not.toContain('98765')
    await user.click(screen.getByRole('button', { name: 'Reveal the number of Meera' }))
    const link = (await screen.findByTestId('phone-link')) as HTMLAnchorElement
    expect(reveal).toHaveBeenCalledTimes(1)
    expect(link.getAttribute('href')).toBe('tel:+919876543210')
    expect(link.textContent).toContain('+91 98765 43210')
    expect(screen.queryByTestId('phone-masked')).toBeNull()
  })

  it('each number is revealed on its own', async () => {
    const revealA = vi.fn().mockResolvedValue('+911111111111')
    const revealB = vi.fn().mockResolvedValue('+912222222222')
    renderWithClient(<><MaskedPhone phone="******1111" reveal={revealA} name="A" /><MaskedPhone phone="******2222" reveal={revealB} name="B" /></>)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Reveal the number of A' }))
    expect(await screen.findAllByTestId('phone-link')).toHaveLength(1)
    expect(revealB).not.toHaveBeenCalled()
    expect(screen.getByTestId('phone-masked').textContent).toBe('******2222')
  })

  it('stays masked and says so when the API refuses (for example the task was closed meanwhile)', async () => {
    const reveal = vi.fn().mockRejectedValue(new Error('409'))
    renderWithClient(<MaskedPhone phone="******3210" reveal={reveal} name="Meera" />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Reveal the number of Meera' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not show the number/)
    expect(screen.getByTestId('phone-masked').textContent).toBe('******3210')
    expect(screen.queryByTestId('phone-link')).toBeNull()
  })
})

describe('CallTasksPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    api.listCallTasks.mockResolvedValue([TASK_OPEN, TASK_MINE, TASK_DONE])
    api.claimCallTask.mockResolvedValue({ ...TASK_OPEN, status: 'in_progress', assigned_to: 7 })
    api.completeCallTask.mockResolvedValue({ ...TASK_OPEN, status: 'done' })
    api.reassignCallTask.mockResolvedValue({ ...TASK_OPEN, assigned_to: 9 })
    users.getUsers.mockResolvedValue({ results: [
      { pk: 9, first_name: 'Ravi', last_name: 'Kumar', username: 'ravi', role: 'school_staff' },
      { pk: 10, first_name: 'Pat', last_name: 'Parent', username: 'pat', role: 'parent' },
    ] })
  })

  it('lists open tasks with student, reason, masked guardian number, due time and escalation info', async () => {
    renderWithClient(<CallTasksPanel />)
    await screen.findAllByTestId('call-task')
    expect(cards()).toHaveLength(2)
    const first = cards()[0]
    expect(within(first).getByTestId('call-task-student').textContent).toBe('Aarav')
    expect(within(first).getByTestId('call-task-reason').textContent).toBe('Absent with no leave on 16 Dec')
    expect(within(first).getByText('Meera Sharma')).toBeTruthy()
    expect(within(first).getByTestId('phone-masked').textContent).toBe('*********3210')
    expect(first.textContent).not.toContain('98765')
    expect(within(first).getByTestId('call-task-overdue')).toBeTruthy()
    expect(within(first).getByTestId('call-task-escalation').textContent).toBe('If nobody calls in time, this goes to the principal.')
    expect(within(first).getByText('Waiting in the queue for the class teacher')).toBeTruthy()
    expect(within(first).getByTestId('severity-chip').textContent).toBe('Level 5: Critical')
    expect(within(cards()[1]).getByText('Assigned to you')).toBeTruthy()
    expect(within(cards()[1]).queryByTestId('call-task-overdue')).toBeNull()
  })

  it('has open / mine / done filters with counts', async () => {
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    expect(screen.getByTestId('call-filter-open').textContent).toBe('Open (2)')
    expect(screen.getByTestId('call-filter-mine').textContent).toBe('Mine (1)')
    expect(screen.getByTestId('call-filter-done').textContent).toBe('Done (1)')
    await user.click(screen.getByTestId('call-filter-mine'))
    expect(cards()).toHaveLength(1)
    expect(within(cards()[0]).getByTestId('call-task-student').textContent).toBe('Diya')
    await user.click(screen.getByTestId('call-filter-done'))
    expect(cards()).toHaveLength(1)
    const result = within(cards()[0]).getByTestId('call-task-result')
    expect(result.textContent).toContain('Result: Reached the parent')
    expect(result.textContent).toContain('Spoke to father, child is ill')
    expect(within(cards()[0]).queryByTestId('masked-phone')).toBeNull()
    expect(screen.getByTestId('call-filter-done').getAttribute('aria-pressed')).toBe('true')
  })

  it('shows a friendly empty state per filter', async () => {
    api.listCallTasks.mockResolvedValue([])
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    expect((await screen.findByTestId('call-tasks-empty')).textContent).toBe('No calls are waiting. Well done.')
    await user.click(screen.getByTestId('call-filter-mine'))
    expect(screen.getByTestId('call-tasks-empty').textContent).toBe('You have not taken any calls yet.')
  })

  it('shows an error with a retry', async () => {
    api.listCallTasks.mockRejectedValueOnce(apiError(500, {}))
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findAllByTestId('call-task')).toHaveLength(2)
  })

  it('claims an unassigned task and refreshes', async () => {
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    // only the unassigned task has a Claim button
    expect(screen.getAllByTestId('call-task-claim')).toHaveLength(1)
    await user.click(screen.getByTestId('call-task-claim'))
    await waitFor(() => expect(api.claimCallTask).toHaveBeenCalledWith('t1'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Task taken. It is yours now.'))
    await waitFor(() => expect(api.listCallTasks.mock.calls.length).toBeGreaterThan(1))
  })

  it('shows "someone else took it" from the server on a lost claim', async () => {
    api.claimCallTask.mockRejectedValue(apiError(409, { detail: 'Someone else already took this task.' }))
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('call-task-claim'))
    expect((await screen.findByRole('alert')).textContent).toBe('Someone else already took this task.')
  })

  it('completing needs notes; the outcome list has the five choices', async () => {
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    await user.click(within(cards()[1]).getByTestId('call-task-complete'))
    const dialog = await screen.findByRole('dialog')
    const options = within(dialog).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Reached the parent', 'No answer', 'Wrong number', 'Promised to pay', 'Other'])
    await user.click(within(dialog).getByTestId('call-complete-submit'))
    expect((await within(dialog).findByText('Please write a short note.')).getAttribute('role')).toBe('alert')
    expect(api.completeCallTask).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText(/Notes/), '   ')
    await user.click(within(dialog).getByTestId('call-complete-submit'))
    expect(api.completeCallTask).not.toHaveBeenCalled()
  })

  it('completes as reached, or as no answer, sending the outcome as chosen', async () => {
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    await user.click(within(cards()[1]).getByTestId('call-task-complete'))
    let dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Notes/), 'Spoke to mother')
    await user.click(within(dialog).getByTestId('call-complete-submit'))
    await waitFor(() => expect(api.completeCallTask).toHaveBeenCalledWith('t2', { notes: 'Spoke to mother', outcome: 'reached' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Call recorded.'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await user.click(within(cards()[0]).getByTestId('call-task-complete'))
    dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('What happened?'), 'no_answer')
    await user.type(within(dialog).getByLabelText(/Notes/), 'rang 3 times')
    await user.click(within(dialog).getByTestId('call-complete-submit'))
    await waitFor(() => expect(api.completeCallTask).toHaveBeenLastCalledWith('t1', { notes: 'rang 3 times', outcome: 'no_answer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('reveals the real number through the API, once for the whole task', async () => {
    api.revealCallTask.mockResolvedValue({ id: 't1', guardian_phone: '+919876543210', contacts: [{ name: 'Meera Sharma', phone: '+919876543210', relation: 'Mother' }] })
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    expect(JSON.stringify(api.listCallTasks.mock.results)).not.toContain('98765')
    await user.click(within(cards()[0]).getByRole('button', { name: 'Reveal the number of Meera Sharma' }))
    const link = (await within(cards()[0]).findByTestId('phone-link')) as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('tel:+919876543210')
    expect(api.revealCallTask).toHaveBeenCalledWith('t1')
  })

  it('shows the server error when completing fails', async () => {
    api.completeCallTask.mockRejectedValue(apiError(409, { detail: 'This task is already closed.' }))
    renderWithClient(<CallTasksPanel />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    await user.click(within(cards()[1]).getByTestId('call-task-complete'))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Notes/), 'x')
    await user.click(within(dialog).getByTestId('call-complete-submit'))
    expect((await within(dialog).findByTestId('error-list')).textContent).toBe('This task is already closed.')
  })

  it('reassign is only offered to admins, and lists only staff of the school', async () => {
    const { unmount } = renderWithClient(<CallTasksPanel />)
    await screen.findAllByTestId('call-task')
    expect(screen.queryByTestId('call-task-reassign')).toBeNull()
    unmount()

    renderWithClient(<CallTasksPanel canReassign />)
    const user = userEvent.setup()
    await screen.findAllByTestId('call-task')
    await user.click(within(cards()[0]).getByTestId('call-task-reassign'))
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).getByRole('option', { name: /Ravi Kumar/ })).toBeTruthy())
    expect(within(dialog).queryByRole('option', { name: /Pat Parent/ })).toBeNull()
    expect((within(dialog).getByTestId('call-reassign-submit') as HTMLButtonElement).disabled).toBe(true)
    await user.selectOptions(within(dialog).getByLabelText('Staff member'), '9')
    await user.click(within(dialog).getByTestId('call-reassign-submit'))
    await waitFor(() => expect(api.reassignCallTask).toHaveBeenCalledWith('t1', 9))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Task reassigned.'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('a read-only viewer sees the tasks but has no action buttons', async () => {
    mockReadOnly = true
    renderWithClient(<CallTasksPanel canReassign />)
    await screen.findAllByTestId('call-task')
    for (const id of ['call-task-claim', 'call-task-complete', 'call-task-reassign']) {expect(screen.queryByTestId(id)).toBeNull()}
  })
})
