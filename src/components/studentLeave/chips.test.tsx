import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@/lib/i18n'
import { LeaveRequestCard } from './LeaveRequestCard'
import { LeaveStatusChip } from './LeaveStatusChip'
import { OnLeaveChip } from './OnLeaveChip'
import { leave } from './testUtils'

describe('chips and card', () => {
  it('status chip spells the status in words for every status', () => {
    const { rerender } = render(<LeaveStatusChip status="pending" />)
    expect(screen.getByTestId('leave-status').textContent).toBe('Pending')
    for (const [s, label] of [['approved', 'Approved'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled']] as const) {
      rerender(<LeaveStatusChip status={s} />)
      expect(screen.getByTestId('leave-status').textContent).toBe(label)
    }
  })

  it('on-leave chip says so and explains itself', () => {
    render(<OnLeaveChip />)
    const chip = screen.getByTestId('on-leave-chip')
    expect(chip.textContent).toBe('On approved leave')
    expect(chip.getAttribute('title')).toBeTruthy()
  })

  it('card shows dates, reason, decision note and the medical note link', () => {
    render(<ul><LeaveRequestCard request={leave({
      status: 'rejected', decision_note: 'Exam that day', attachment_url: 'https://x/files/t/n.pdf', decided_by_name: 'Mr Das',
      half_day: true, session: 'morning', can_cancel: false,
    })} showStudent actions={<button>Act</button>} /></ul>)
    expect(screen.getByText('Aarav Rao')).toBeTruthy()
    expect(screen.getByText(/12-14 Dec/)).toBeTruthy()
    expect(screen.getByText('Rejected')).toBeTruthy()
    expect(screen.getByText('Half day (Morning)')).toBeTruthy()
    expect(screen.getByText(/Exam that day/)).toBeTruthy()
    expect(screen.getByText(/Fever/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /View attachment/ }).getAttribute('href')).toBe('https://x/files/t/n.pdf')
    expect(screen.getByText(/Rejected by Mr Das/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Act' })).toBeTruthy()
  })

  it('card without student or attachment stays quiet', () => {
    render(<ul><LeaveRequestCard request={leave()} /></ul>)
    expect(screen.queryByText('Aarav Rao')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
