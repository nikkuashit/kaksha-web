import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { adaptPrincipalToday, principalTodayApi } from './principalTodayApi'

vi.mock('axios')
const PERCENT = 21.7
const mocked = vi.mocked(axios, true)

describe('principal today adapter', () => {
  beforeEach(() => vi.resetAllMocks())

  it('calls the single endpoint and coerces values', async () => {
    mocked.get.mockResolvedValue({
      data: {
        date: '2026-12-07', school_name: 'A', is_school_day: true, holiday: null,
        money: {
          collected_today: '300.00', collected_month: 900, pending_amount: 4000, overdue_amount: 3600,
          overdue_fee_count: 3, overdue_family_count: 2, expected_amount: 4600, collected_percent: 21.7,
          top_overdue: [{ family: 'Par Ent', phone: '99', students: ['A', 'B'], amount_due: 1600, days_overdue: 10, fee_count: 2 }],
        },
        actions: [{ key: 'leave_approvals', label: 'Leave', count: '2', link: '/admin/leave-approvals', items: [{ id: '1', title: 'T', subtitle: 'S', date: null }] }],
      },
    })
    const d = await principalTodayApi.get()
    expect(mocked.get.mock.calls[0][0]).toContain('/reports/dashboard/principal_today/')
    expect(d.money.collected_today).toBe(300)
    expect(d.money.collected_percent).toBe(PERCENT)
    expect(d.money.top_overdue[0]).toMatchObject({ family: 'Par Ent', amount_due: 1600, students: ['A', 'B'] })
    expect(d.actions[0]).toMatchObject({ key: 'leave_approvals', count: 2 })
    expect(d.actions[0].items[0].date).toBeNull()
  })

  it('keeps nulls and empty lists instead of inventing numbers', () => {
    const d = adaptPrincipalToday({ money: { collected_percent: null }, engagement: { signed_in_percent: null } })
    expect(d.money.collected_percent).toBeNull()
    expect(d.engagement.signed_in_percent).toBeNull()
    expect(d.money.top_overdue).toEqual([])
    expect(d.actions).toEqual([])
    expect(d.attendance.students.sections_not_marked).toEqual([])
    expect(d.attendance.no_teacher.items).toEqual([])
    expect(d.is_school_day).toBe(true)
  })

  it('survives a null or garbage payload', () => {
    expect(adaptPrincipalToday(null).money.pending_amount).toBe(0)
    expect(adaptPrincipalToday({ actions: 'x', money: { pending_amount: 'abc' } }).money.pending_amount).toBe(0)
  })
})
