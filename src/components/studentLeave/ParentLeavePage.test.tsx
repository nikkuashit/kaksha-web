import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { toast } from 'sonner'
import { studentLeaveApi } from '@/services/api/studentLeaveApi'
import * as parentApi from '@/services/api/parentDashboardApi'
import { ParentLeavePage } from './ParentLeavePage'
import { last, leave, page, wrap } from './testUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
let readOnly = false
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ readOnly }) }))

const child = (id: string, name: string) => ({ id, name, admission_number: id, section: null, grade: null, photo_url: null, status: 'active' })
const two = { children: [child('s1', 'Aarav Rao'), child('s2', 'Diya Rao')], count: 2 }

describe('ParentLeavePage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    readOnly = false
  })

  it('lists the first child requests with statuses and the decision note', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([
      leave({ id: 'a', status: 'approved', can_cancel: true }),
      leave({ id: 'b', status: 'rejected', decision_note: 'Exam that day', can_cancel: false, from_date: '2026-12-20', to_date: '2026-12-20', days: 1 }),
    ]))
    wrap(<ParentLeavePage />)
    await screen.findAllByTestId('leave-status')
    expect(screen.getAllByTestId('leave-status').map((e) => e.textContent)).toEqual(['Approved', 'Rejected'])
    expect(screen.getByText(/Exam that day/)).toBeTruthy()
    expect(last(list.mock.calls)?.[0]).toMatchObject({ student: 's1' })
    expect(screen.getAllByRole('button', { name: 'Cancel request' })).toHaveLength(1)
  })

  it('switching child reloads that child only', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const user = userEvent.setup()
    wrap(<ParentLeavePage />)
    await screen.findAllByTestId('leave-status')
    await user.selectOptions(screen.getByLabelText('Choose a child'), 's2')
    await waitFor(() => expect(last(list.mock.calls)?.[0]).toMatchObject({ student: 's2' }))
  })

  it('honours the child from the link only when it is the parent own child', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([]))
    wrap(<ParentLeavePage initialChildId="someone-elses" />)
    await waitFor(() => expect(last(list.mock.calls)?.[0]).toMatchObject({ student: 's1' }))
    expect(list.mock.calls.some((c) => c[0]?.student === 'someone-elses')).toBe(false)
  })

  it('shows a friendly empty state', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([]))
    wrap(<ParentLeavePage />)
    expect(await screen.findByText('No leave requests yet')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Apply for leave/ })).toBeTruthy()
  })

  it('shows an error with retry when loading fails', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    const list = vi.spyOn(studentLeaveApi, 'list').mockRejectedValueOnce(new Error('x')).mockResolvedValue(page([leave()]))
    const user = userEvent.setup()
    wrap(<ParentLeavePage />)
    expect(await screen.findByText('We could not load the leave requests')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect((await screen.findByTestId('leave-status')).textContent).toBe('Pending')
    expect(list).toHaveBeenCalledTimes(2)
  })

  it('no children: says so and hides apply', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue({ children: [], count: 0 })
    wrap(<ParentLeavePage />)
    expect(await screen.findByText('No children found')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Apply for leave/ })).toBeNull()
  })

  it('cancel asks first; "no" keeps it, "yes" cancels and toasts', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const cancel = vi.spyOn(studentLeaveApi, 'cancel').mockResolvedValue(leave({ status: 'cancelled' }))
    const user = userEvent.setup()
    wrap(<ParentLeavePage />)
    await user.click(await screen.findByRole('button', { name: 'Cancel request' }))
    let dlg = await screen.findByRole('alertdialog')
    expect(within(dlg).getByText('Cancel this leave request?')).toBeTruthy()
    await user.click(within(dlg).getByRole('button', { name: 'No, keep it' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(cancel).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Cancel request' }))
    dlg = await screen.findByRole('alertdialog')
    await user.click(within(dlg).getByRole('button', { name: 'Yes, cancel it' }))
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('r1'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Leave request cancelled.'))
  })

  it('a failed cancel shows an error toast', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    vi.spyOn(studentLeaveApi, 'cancel').mockRejectedValue(new Error('400'))
    const user = userEvent.setup()
    wrap(<ParentLeavePage />)
    await user.click(await screen.findByRole('button', { name: 'Cancel request' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Yes, cancel it' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not cancel. It may already have been decided.'))
  })

  it('opens the apply dialog', async () => {
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([]))
    const user = userEvent.setup()
    wrap(<ParentLeavePage />)
    await user.click(await screen.findByRole('button', { name: /Apply for leave/ }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })

  it('read-only accounts cannot apply or cancel', async () => {
    readOnly = true
    vi.spyOn(parentApi, 'getMyChildren').mockResolvedValue(two)
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    wrap(<ParentLeavePage />)
    expect((await screen.findByTestId('leave-status')).textContent).toBe('Pending')
    expect(screen.queryByRole('button', { name: /Apply for leave/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancel request' })).toBeNull()
    expect(screen.getByText('This account can only view leave requests.')).toBeTruthy()
  })
})
