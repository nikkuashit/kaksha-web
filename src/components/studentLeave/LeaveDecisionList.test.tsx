import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { toast } from 'sonner'
import { academicsService } from '@/services/api/academicsApi'
import { studentLeaveApi } from '@/services/api/studentLeaveApi'
import { LeaveDecisionList } from './LeaveDecisionList'
import { last, leave, page, wrap } from './testUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
let readOnly = false
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ readOnly }) }))

describe('LeaveDecisionList (staff)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    readOnly = false
  })

  it('shows pending requests for my sections, with child, section and reason', async () => {
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    wrap(<LeaveDecisionList mode="staff" />)
    expect(await screen.findByText('Aarav Rao')).toBeTruthy()
    expect(screen.getByText('Class 5A')).toBeTruthy()
    expect(screen.getByText(/Fever/)).toBeTruthy()
    expect(list.mock.calls[0][0]).toMatchObject({ status: 'pending' })
  })

  it('approves with an optional note after reading the consequence', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const approve = vi.spyOn(studentLeaveApi, 'approve').mockResolvedValue(leave({ status: 'approved' }))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    const dlg = await screen.findByRole('dialog')
    expect(within(dlg).getByText(/informational, not as an emergency/)).toBeTruthy()
    await user.type(within(dlg).getByLabelText('Note (optional)'), 'Get well soon')
    await user.click(within(dlg).getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(approve).toHaveBeenCalledWith('r1', 'Get well soon'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Leave approved.'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('rejects without a note', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const reject = vi.spyOn(studentLeaveApi, 'reject').mockResolvedValue(leave({ status: 'rejected' }))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    await user.click(await screen.findByRole('button', { name: 'Reject' }))
    const dlg = await screen.findByRole('dialog')
    expect(within(dlg).getByText(/will count as absent/)).toBeTruthy()
    await user.click(within(dlg).getByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(reject).toHaveBeenCalledWith('r1', ''))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Leave rejected.'))
  })

  it('keeps the dialog open and explains when the request was already decided', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const err = Object.assign(new Error('x'), { isAxiosError: true, response: { status: 400, data: { status: ['This request is already approved.'] } } })
    vi.spyOn(studentLeaveApi, 'approve').mockRejectedValue(err)
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }))
    expect((await screen.findByRole('alert')).textContent).toBe('This request is already approved.')
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('cancel in the dialog changes nothing', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const approve = vi.spyOn(studentLeaveApi, 'approve')
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(approve).not.toHaveBeenCalled()
  })

  it('history tab asks for decided requests and offers no actions', async () => {
    const list = vi.spyOn(studentLeaveApi, 'list').mockImplementation((f) =>
      Promise.resolve(page(f?.status === 'pending' ? [] : [leave({ status: 'approved', decided_by_name: 'Mr Das' })])))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    expect(await screen.findByText('Nothing waiting')).toBeTruthy()
    await user.click(screen.getByRole('tab', { name: 'History' }))
    expect(await screen.findByText(/Approved by Mr Das/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    expect(last(list.mock.calls)?.[0]).toMatchObject({ status: 'approved,rejected,cancelled' })
    expect(screen.getByRole('tab', { name: 'History' }).getAttribute('aria-selected')).toBe('true')
  })

  it('error state has a retry that reloads', async () => {
    const list = vi.spyOn(studentLeaveApi, 'list').mockRejectedValueOnce(new Error('x')).mockResolvedValue(page([leave()]))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="staff" />)
    expect(await screen.findByText('We could not load leave requests')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Aarav Rao')).toBeTruthy()
    expect(list).toHaveBeenCalledTimes(2)
  })

  it('read-only viewers get no approve / reject buttons', async () => {
    readOnly = true
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    wrap(<LeaveDecisionList mode="staff" />)
    expect(await screen.findByText('Aarav Rao')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull()
  })
})

describe('LeaveDecisionList (admin)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    readOnly = false
    vi.spyOn(academicsService, 'getSections').mockResolvedValue({ results: [{ id: 'sec1', full_name: 'Class 5A' }] } as never)
  })

  it('filters by status, section and dates and can clear them', async () => {
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave()]))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="admin" />)
    await screen.findByText('Aarav Rao')
    await user.selectOptions(screen.getByLabelText('Status'), 'approved')
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Section' }), 'sec1')
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-31' } })
    await waitFor(() => expect(last(list.mock.calls)?.[0]).toMatchObject({
      status: 'approved', section: 'sec1', date_from: '2026-12-01', date_to: '2026-12-31', page: 1,
    }))
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    await waitFor(() => expect(last(list.mock.calls)?.[0]?.status).toBeUndefined())
  })

  it('shows "no match" for a filtered empty list and "empty" otherwise', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([]))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="admin" />)
    expect(await screen.findByText('No leave requests yet')).toBeTruthy()
    await user.selectOptions(screen.getByLabelText('Status'), 'rejected')
    expect(await screen.findByText('No requests match these filters')).toBeTruthy()
  })

  it('admin can approve a pending request', async () => {
    vi.spyOn(studentLeaveApi, 'list').mockResolvedValue(page([leave(), leave({ id: 'r2', status: 'approved', can_cancel: false })]))
    const approve = vi.spyOn(studentLeaveApi, 'approve').mockResolvedValue(leave({ status: 'approved' }))
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="admin" />)
    const approveButtons = await screen.findAllByRole('button', { name: 'Approve' })
    expect(approveButtons).toHaveLength(1)
    await user.click(approveButtons[0])
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(approve).toHaveBeenCalledWith('r1', ''))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('pages through long lists', async () => {
    const list = vi.spyOn(studentLeaveApi, 'list').mockResolvedValue({ ...page([leave()]), count: 45 })
    const user = userEvent.setup()
    wrap(<LeaveDecisionList mode="admin" />)
    expect(await screen.findByText('Page 1 of 3')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(last(list.mock.calls)?.[0]).toMatchObject({ page: 2 }))
    expect(await screen.findByText('Page 2 of 3')).toBeTruthy()
  })
})
