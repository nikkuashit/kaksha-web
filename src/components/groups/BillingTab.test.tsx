import { describe, it, expect, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import '@/lib/i18n'
import { BillingTab } from './BillingTab'
import { renderWithClient } from './groupsTestData'
import { normalizeBilling } from '../../services/api/groupsApi'

const API = 'http://localhost:8000'
const line = (kind: string, amount: number) => ({ kind, key: kind, label: kind, amount })

const RESPONSE = {
  schools: [
    {
      slug: 'a', name: 'School A', student_count: 100, price_per_student: 16, subtotal: 1600, gst_amount: 50,
      calculated_total: 1650, amount_payable: 0, subscription_status: 'active',
      breakdown: { lines: [line('base', 1000), line('module', 200), line('notification_tier', 400), line('overage', 12.5), line('gst', 50)] },
    },
    {
      slug: 'b', name: 'School B', student_count: 10, price_per_student: 5, subtotal: 50, gst_amount: 9,
      calculated_total: 59, amount_payable: 0, subscription_status: 'trial',
      breakdown: { lines: [line('custom_rate', 50), line('gst', 9)] },
    },
  ],
  total: {
    student_count: 110, subtotal: 1650, gst_amount: 59, calculated_total: 1709, amount_payable: 0, billing_enabled: false,
    breakdown: { by_kind: { base: 1000, custom_rate: 50, module: 200, notification_tier: 400, overage: 12.5, gst: 59 } },
  },
}

beforeEach(() => localStorage.setItem('token', 't'))

describe('normalizeBilling', () => {
  it('sums modules, notification plan and overage per school and flags custom prices', () => {
    const b = normalizeBilling(RESPONSE)
    expect(b.schools.map((s) => [s.addons_amount, s.custom_price])).toEqual([[612.5, false], [0, true]])
    expect(b.total.addons_amount).toBe(612.5)
  })

  it('stays compatible with a response that has no breakdown (older API)', () => {
    const b = normalizeBilling({ schools: [{ slug: 'x', name: 'X', subtotal: 10 }], total: { subtotal: 10 } })
    expect(b.schools[0].addons_amount).toBe(0)
    expect(b.schools[0].custom_price).toBe(false)
    expect(b.total.addons_amount).toBe(0)
  })
})

describe('BillingTab with the itemised breakdown', () => {
  it('adds a modules-and-notifications column and total, and marks the special price', async () => {
    server.use(http.get(`${API}/groups/7/billing/`, () => HttpResponse.json(RESPONSE)))
    renderWithClient(<BillingTab groupId="7" />)
    const table = await screen.findByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'Modules and notifications' })).toBeTruthy()
    const rowA = within(table).getByRole('row', { name: /School A/ })
    expect(rowA.textContent).toContain('₹612.50')
    expect(within(table).getByRole('row', { name: /School B/ }).textContent).toContain('special price')
    expect(screen.getByTestId('billing-total').textContent).toContain('₹612.50')
    expect(screen.getByTestId('billing-total').textContent).toContain('₹1,709')
  })
})
