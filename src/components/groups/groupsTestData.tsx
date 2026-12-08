/** Shared fixtures + render helper for the group screen tests. */
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import '@/lib/i18n'
import type { GroupDashboard, MyGroup } from '../../services/api/groupsApi'

export const MY_GROUPS: MyGroup[] = [
  {
    id: 7,
    name: 'Sunrise Education Trust',
    slug: 'sunrise',
    role: 'owner',
    schools: [
      { id: 1, slug: 'sunrise-north', name: 'Sunrise North', short_name: 'North', location: 'Pune', is_active: true, subscription_status: 'active', student_count: 420 },
      { id: 2, slug: 'sunrise-south', name: 'Sunrise South', short_name: 'South', location: 'Nashik', is_active: true, subscription_status: 'trial', student_count: 300 },
      { id: 3, slug: 'sunrise-east', name: 'Sunrise East', short_name: 'East', location: 'Thane', is_active: true, subscription_status: 'active', student_count: 150 },
    ],
  },
]

export const DASHBOARD: GroupDashboard = {
  group: { id: 7, name: 'Sunrise Education Trust' },
  generated_at: '2026-12-08T09:30:00Z',
  totals: {
    schools: 3,
    students: 870,
    staff: 61,
    fees_billed: 4500000,
    fees_collected: 3300000,
    fees_outstanding: 1200000,
    attendance_percent_today: 88.4,
    chronic_absent_students: 19,
  },
  schools: [
    { slug: 'sunrise-north', name: 'Sunrise North', students: 420, staff: 30, attendance_percent_today: 94, sections_not_marked: 0, fees_billed: 2000000, fees_collected: 1900000, fees_outstanding: 100000, collection_percent: 95, chronic_absent_students: 4, subscription_status: 'active' },
    { slug: 'sunrise-south', name: 'Sunrise South', students: 300, staff: 21, attendance_percent_today: 72, sections_not_marked: 3, fees_billed: 1700000, fees_collected: 800000, fees_outstanding: 900000, collection_percent: 47, chronic_absent_students: 12, subscription_status: 'trial' },
    { slug: 'sunrise-east', name: 'Sunrise East', students: 150, staff: 10, attendance_percent_today: null, sections_not_marked: 0, fees_billed: 800000, fees_collected: 600000, fees_outstanding: 200000, collection_percent: 75, chronic_absent_students: 3, subscription_status: 'active' },
  ],
}

export function renderWithClient(ui: ReactElement, client?: QueryClient) {
  const queryClient = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return { queryClient, ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>) }
}
