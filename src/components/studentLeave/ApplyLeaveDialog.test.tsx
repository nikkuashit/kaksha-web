import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { toast } from 'sonner'
import { studentLeaveApi } from '@/services/api/studentLeaveApi'
import { ApplyLeaveDialog } from './ApplyLeaveDialog'
import { addDaysIso, todayIso } from './leaveFormat'
import { leave, wrap } from './testUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const kids = [{ id: 's1', name: 'Aarav' }, { id: 's2', name: 'Diya' }]
const tomorrow = addDaysIso(todayIso(), 1)

function open(onOpenChange = vi.fn(), list = kids) {
  wrap(<ApplyLeaveDialog open onOpenChange={onOpenChange} kids={list} />)
  return onOpenChange
}
const setDate = (label: string, v: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: v } })

describe('ApplyLeaveDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('needs dates before it sends anything', async () => {
    const apply = vi.spyOn(studentLeaveApi, 'apply')
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Choose the dates.')
    expect(apply).not.toHaveBeenCalled()
  })

  it('sends the chosen child, dates and reason, then closes with a toast', async () => {
    const apply = vi.spyOn(studentLeaveApi, 'apply').mockResolvedValue(leave())
    const user = userEvent.setup()
    const onOpenChange = open()
    await user.selectOptions(screen.getByLabelText('Child'), 's2')
    setDate('From', tomorrow)
    setDate('To', addDaysIso(tomorrow, 2))
    await user.selectOptions(screen.getByLabelText('Reason'), 'travel')
    await user.type(screen.getByLabelText('Details'), 'Wedding in Pune')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1))
    expect(apply.mock.calls[0][0]).toMatchObject({
      student: 's2', from_date: tomorrow, to_date: addDaysIso(tomorrow, 2), reason_type: 'travel',
      reason: 'Wedding in Pune', half_day: false, session: '',
    })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Leave request sent to the school.'))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('half day is only for a single date and needs a session', async () => {
    const apply = vi.spyOn(studentLeaveApi, 'apply').mockResolvedValue(leave())
    const user = userEvent.setup()
    open(vi.fn(), [kids[0]])
    expect(screen.queryByLabelText('Child')).toBeNull()
    const half = screen.getByLabelText('Half day only') as HTMLInputElement
    expect(half.disabled).toBe(true)
    setDate('From', tomorrow)
    expect(half.disabled).toBe(false)
    setDate('To', addDaysIso(tomorrow, 1))
    expect(half.disabled).toBe(true)
    setDate('To', tomorrow)
    await user.click(half)
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Choose morning or afternoon.')
    await user.selectOptions(screen.getByLabelText('Which half?'), 'afternoon')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(apply).toHaveBeenCalled())
    expect(apply.mock.calls[0][0]).toMatchObject({ half_day: true, session: 'afternoon' })
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('"Other" needs a reason; sick does not', async () => {
    const apply = vi.spyOn(studentLeaveApi, 'apply').mockResolvedValue(leave())
    const user = userEvent.setup()
    open()
    setDate('From', tomorrow)
    await user.selectOptions(screen.getByLabelText('Reason'), 'other')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Please tell the school the reason.')
    expect(apply).not.toHaveBeenCalled()
  })

  it('refuses dates too far back or spans over 30 days', async () => {
    const user = userEvent.setup()
    open()
    setDate('From', addDaysIso(todayIso(), -9))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toContain('at most 7 days in the past')
    setDate('From', tomorrow)
    fireEvent.change(screen.getByLabelText('To'), { target: { value: addDaysIso(tomorrow, 40) } })
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('at most 30 days'))
  })

  it('checks the medical note on the client and lets the parent remove it', async () => {
    const user = userEvent.setup({ applyAccept: false })
    open()
    const input = screen.getByLabelText('Medical note (optional)') as HTMLInputElement
    await user.upload(input, new File(['x'], 'virus.exe'))
    expect((await screen.findByText('Only PDF, JPG, PNG or WebP files can be attached.'))).toBeTruthy()
    await user.upload(input, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.pdf'))
    expect(await screen.findByText('That file is larger than 5 MB.')).toBeTruthy()
    await user.upload(input, new File(['%PDF'], 'note.pdf'))
    expect(await screen.findByText('note.pdf')).toBeTruthy()
    expect(screen.queryByText('That file is larger than 5 MB.')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove file' }))
    expect(screen.queryByText('note.pdf')).toBeNull()
  })

  it('sends the attachment, and shows the server message on a 400', async () => {
    const err = Object.assign(new Error('bad'), { isAxiosError: true, response: { status: 400, data: { from_date: ['This child already has a leave request for some of these dates.'] } } })
    const apply = vi.spyOn(studentLeaveApi, 'apply').mockRejectedValue(err)
    const user = userEvent.setup()
    open()
    setDate('From', tomorrow)
    await user.upload(screen.getByLabelText('Medical note (optional)'), new File(['%PDF'], 'note.pdf', { type: 'application/pdf' }))
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toContain('already has a leave request')
    expect(apply.mock.calls[0][0].attachment?.name).toBe('note.pdf')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('says so when the same request was already sent', async () => {
    vi.spyOn(studentLeaveApi, 'apply').mockResolvedValue(leave({ merged: true }))
    const user = userEvent.setup()
    open()
    setDate('From', tomorrow)
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('This request was already sent earlier.'))
  })

  it('falls back to a friendly message on a network error', async () => {
    vi.spyOn(studentLeaveApi, 'apply').mockRejectedValue(new Error('Network Error'))
    const user = userEvent.setup()
    open()
    setDate('From', tomorrow)
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Could not send the request. Please try again.')
  })
})
