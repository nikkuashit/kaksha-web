import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import type { StudentLeaveRequest } from '@/services/api/studentLeaveApi'

export function wrap(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

export const leave = (over: Partial<StudentLeaveRequest> = {}): StudentLeaveRequest => ({
  id: 'r1', student: 's1', student_name: 'Aarav Rao', admission_number: 'A1', section_id: 'sec1', section_name: 'Class 5A',
  from_date: '2026-12-12', to_date: '2026-12-14', days: 3, reason_type: 'sick', reason: 'Fever', half_day: false, session: '',
  attachment_url: null, attachment_name: '', status: 'pending', requested_by_name: 'Meena Rao', decided_by_name: '',
  decided_at: null, decision_note: '', can_cancel: true, created_at: '2026-12-10T08:00:00Z', updated_at: '', ...over,
})

export const page = (results: StudentLeaveRequest[]) => ({ count: results.length, next: null, previous: null, results })

/** Last element (the tsconfig lib has no Array.prototype.at). */
export const last = <T,>(a: T[]): T => a[a.length - 1]
