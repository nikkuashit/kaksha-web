import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}))
vi.mock('./SendRemindersButton', () => ({ SendRemindersButton: () => <button>Send reminders</button> }))

import { PrincipalTodayView } from './PrincipalTodayView'
import { adaptPrincipalToday } from '@/services/api/principalTodayApi'

const allClear = adaptPrincipalToday({
  date: '2026-12-07', school_name: 'Kaksha School', is_school_day: true,
  attendance: { students: { enrolled: 10, present: 9, absent: 1, not_marked: 0, sections_total: 2 } },
  actions: [
    { key: 'leave_approvals', label: 'Leave approvals', count: 0, link: '', items: [] },
    { key: 'id_cards_ready', label: 'ID cards ready to print', count: 0, link: '', items: [] },
  ],
})

const busy = adaptPrincipalToday({
  date: '2026-12-07', school_name: 'Kaksha School', is_school_day: true,
  money: {
    collected_today: 300, collected_month: 900, pending_amount: 4000, overdue_amount: 3600,
    overdue_family_count: 2, expected_amount: 4600, collected_percent: 21.7,
    top_overdue: [{ family: 'Sharma family', phone: '99', students: ['Aman'], amount_due: 2000, days_overdue: 4, fee_count: 1 }],
  },
  attendance: {
    students: {
      enrolled: 10, present: 4, absent: 1, not_marked: 5, sections_total: 2,
      sections_not_marked: [{ section_id: 's2', section: 'Class 5B', class_teacher: 'Ms Rao', enrolled: 5, not_marked: 5, marked: false }],
    },
    no_teacher: { count: 1, timetable_set_up: true, items: [{ entry_id: 'e1', section: 'Class 5A', period: 'P1', start_time: '08:00', subject: 'Maths', teacher: 'Mr Das', reason: 'on_leave' }] },
  },
  actions: [{ key: 'leave_approvals', label: 'Leave approvals', count: 2, link: '', items: [{ id: '1', title: 'Asha', subtitle: 'Casual, 1 day(s)', date: null }] }],
  engagement: { parents_total: 4, parents_signed_in: 1, parents_never_signed_in: 3, signed_in_percent: 25, notifications_this_week: 7 },
})

describe('PrincipalTodayView', () => {
  it('shows a skeleton while loading', () => {
    render(<PrincipalTodayView data={undefined} isLoading isError={false} onRetry={vi.fn()} />)
    expect(screen.getByRole('status')).toBeTruthy()
    expect(screen.queryByText('Needs your action')).toBeNull()
  })

  it('shows an error with retry and no numbers', async () => {
    const onRetry = vi.fn()
    render(<PrincipalTodayView data={undefined} isLoading={false} isError onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toBeTruthy()
    await userEvent.setup().click(screen.getByRole('button', { name: /retry/i }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('says all clear when nothing needs action', () => {
    render(<PrincipalTodayView data={allClear} isLoading={false} isError={false} onRetry={vi.fn()} />)
    expect(screen.getByText('All clear')).toBeTruthy()
    expect(screen.getByText(/No overdue fees/)).toBeTruthy()
    expect(screen.getByText(/Every class has marked attendance/)).toBeTruthy()
    expect(screen.getByText(/No parent accounts yet/)).toBeTruthy()
  })

  it('lists what needs action, first, with links and real numbers', () => {
    render(<PrincipalTodayView data={busy} isLoading={false} isError={false} onRetry={vi.fn()} />)
    expect(screen.queryByText('All clear')).toBeNull()
    const leave = screen.getByText('Leave approvals').closest('a')
    expect(leave?.getAttribute('href')).toBe('/admin/leave-approvals')
    expect(screen.getByText('Sections that have not marked attendance').closest('a')?.getAttribute('href')).toBe('/admin/attendance')
    expect(screen.getByText('Periods with no teacher today').closest('a')?.getAttribute('href')).toBe('/admin/timetable/substitutions')
    expect(screen.getByText('₹3,600')).toBeTruthy()
    expect(screen.getByText('Sharma family')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Send reminders' })).toBeTruthy()
    expect(screen.getByText(/Class 5B · Ms Rao/)).toBeTruthy()
    expect(screen.getByText('25%', { exact: false })).toBeTruthy()
    // action list comes before the fees section
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings.indexOf('Needs your action')).toBeLessThan(headings.indexOf('Fees'))
  })
})
