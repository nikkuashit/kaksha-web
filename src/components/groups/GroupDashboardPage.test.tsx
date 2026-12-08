import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'

const selectOrgSlug = vi.fn()
vi.mock('../../lib/orgSlug', async (orig) => ({
  ...(await orig<typeof import('../../lib/orgSlug')>()),
  selectOrgSlug: (...a: unknown[]) => selectOrgSlug(...a),
}))
const downloadFile = vi.fn()
vi.mock('../../lib/downloadPdf', () => ({ downloadFile: (...a: unknown[]) => downloadFile(...a) }))

import { GroupDashboardPage } from './GroupDashboardPage'
import { DASHBOARD, MY_GROUPS, renderWithClient } from './groupsTestData'
import { attentionReasons, sortSchools } from './groupUtils'

const API = 'http://localhost:8000'

function useApi(role: 'owner' | 'viewer' = 'owner') {
  server.use(
    http.get(`${API}/groups/mine/`, () => HttpResponse.json({ groups: [{ ...MY_GROUPS[0], role }] })),
    http.get(`${API}/groups/7/dashboard/`, () => HttpResponse.json(DASHBOARD)),
    http.get(`${API}/groups/7/billing/`, () =>
      HttpResponse.json({
        schools: [{ slug: 'sunrise-north', name: 'Sunrise North', student_count: 420, price_per_student: 100, subtotal: 42000, gst_amount: 3000, calculated_total: 45000, amount_payable: 0, subscription_status: 'active' }],
        total: { student_count: 420, subtotal: 42000, gst_amount: 3000, calculated_total: 45000, amount_payable: 0 },
      }),
    ),
  )
}

beforeEach(() => {
  selectOrgSlug.mockReset()
  downloadFile.mockReset()
  localStorage.setItem('token', 't')
})

describe('attention rules and sorting (pure)', () => {
  it('flags low collection, low attendance and unmarked sections only', () => {
    const [north, south, east] = DASHBOARD.schools
    expect(attentionReasons(north)).toEqual([])
    expect(attentionReasons(south)).toEqual(['lowCollection', 'lowAttendance', 'notMarked'])
    expect(attentionReasons(east)).toEqual([]) // attendance not marked yet is not "low"
    expect(attentionReasons({ ...north, fees_billed: 0, collection_percent: 0 })).toEqual([])
  })

  it('sorts, keeps missing values last in both directions', () => {
    const asc = sortSchools(DASHBOARD.schools, 'attendance_percent_today', 'asc').map((s) => s.slug)
    const desc = sortSchools(DASHBOARD.schools, 'attendance_percent_today', 'desc').map((s) => s.slug)
    expect(asc).toEqual(['sunrise-south', 'sunrise-north', 'sunrise-east'])
    expect(desc).toEqual(['sunrise-north', 'sunrise-south', 'sunrise-east'])
  })
})

describe('GroupDashboardPage', () => {
  it('shows the group name, KPI totals and one row per school', async () => {
    useApi()
    renderWithClient(<GroupDashboardPage />)
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Sunrise Education Trust')
    expect(await screen.findByLabelText('Group totals')).toBeTruthy()
    expect(await screen.findByText('870')).toBeTruthy()
    expect(screen.getByText('₹45,00,000')).toBeTruthy()
    expect(screen.getByText('88%')).toBeTruthy()
    expect(screen.getAllByTestId(/^school-row-/)).toHaveLength(3)
  })

  it('highlights only schools that need attention and says why', async () => {
    useApi()
    renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    expect(screen.getByTestId('school-row-sunrise-south').getAttribute('data-attention')).toBe('true')
    expect(screen.getByTestId('school-row-sunrise-north').getAttribute('data-attention')).toBe('false')
    expect(screen.getByTestId('school-row-sunrise-east').getAttribute('data-attention')).toBe('false')
    const south = within(screen.getByTestId('school-row-sunrise-south'))
    expect(south.getByText('Fee collection is below 60%')).toBeTruthy()
    expect(south.getByText('Attendance today is below 80%')).toBeTruthy()
    expect(south.getByText('3 classes have not marked attendance')).toBeTruthy()
    expect(screen.getByText('1 school needs attention (highlighted below).')).toBeTruthy()
  })

  it('sorts when a column header is clicked and reverses on a second click', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    const slugs = () => screen.getAllByTestId(/^school-row-/).map((r) => r.getAttribute('data-testid')?.replace('school-row-', ''))
    expect(slugs()).toEqual(['sunrise-east', 'sunrise-north', 'sunrise-south']) // by name
    await user.click(screen.getByRole('button', { name: /^Students/ }))
    expect(slugs()).toEqual(['sunrise-north', 'sunrise-south', 'sunrise-east']) // biggest first
    await user.click(screen.getByRole('button', { name: /^Students/ }))
    expect(slugs()).toEqual(['sunrise-east', 'sunrise-south', 'sunrise-north'])
    await user.click(screen.getByRole('button', { name: /^Fees collected/ }))
    expect(slugs()[0]).toBe('sunrise-south') // worst collection first
    const header = screen.getByRole('columnheader', { name: /Fees collected/ })
    expect(header.getAttribute('aria-sort')).toBe('ascending')
  })

  it('"Open school" sets the school (with the group role), clears the query cache and goes to /admin', async () => {
    useApi('viewer')
    const user = userEvent.setup()
    const { queryClient } = renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    expect(queryClient.getQueryCache().getAll().length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Open Sunrise South' }))
    expect(selectOrgSlug).toHaveBeenCalledWith('sunrise-south', { to: '/admin', groupRole: 'viewer', groupId: 7 })
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
  })

  it('only owners get the Add school button', async () => {
    useApi('viewer')
    renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    expect(screen.queryByRole('button', { name: 'Add school' })).toBeNull()
    expect(screen.getByText(/Viewer \(read-only\)/)).toBeTruthy()
  })

  it('shows the billing tab with the group total', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    await user.click(screen.getByRole('tab', { name: 'Billing' }))
    const total = await screen.findByTestId('billing-total')
    expect(within(total).getByText('Group total')).toBeTruthy()
    expect(within(total).getAllByText('₹45,000').length).toBeGreaterThan(0)
  })

  it('downloads each report as csv or xlsx', async () => {
    useApi()
    const user = userEvent.setup()
    renderWithClient(<GroupDashboardPage />)
    await screen.findByTestId('school-row-sunrise-south')
    await user.click(screen.getByRole('tab', { name: 'Reports' }))
    await user.click(screen.getByRole('button', { name: 'Download Students as CSV' }))
    await waitFor(() => expect(downloadFile).toHaveBeenCalledWith('/groups/7/reports/students/', 'group-students.csv', { format: 'csv' }))
    await user.click(screen.getByRole('button', { name: 'Download Attendance as Excel' }))
    await waitFor(() => expect(downloadFile).toHaveBeenCalledWith('/groups/7/reports/attendance/', 'group-attendance.xlsx', { format: 'xlsx' }))
  })

  it('shows an error state with a retry, and an empty state', async () => {
    server.use(
      http.get(`${API}/groups/mine/`, () => HttpResponse.json({ groups: [MY_GROUPS[0]] })),
      http.get(`${API}/groups/7/dashboard/`, () => HttpResponse.json({ detail: 'boom' }, { status: 500 })),
    )
    const { unmount } = renderWithClient(<GroupDashboardPage />)
    expect(await screen.findByText('We could not load this')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
    unmount()

    server.use(http.get(`${API}/groups/mine/`, () => HttpResponse.json({ groups: [] })))
    renderWithClient(<GroupDashboardPage />)
    expect(await screen.findByText('No school group yet')).toBeTruthy()
  })
})
