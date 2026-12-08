import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { NurseDesk } from './NurseDesk'
import { nurseApi, type NurseDashboard } from '@/services/api/nurseApi'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))

const data: NurseDashboard = {
  overdue_count: 1, upcoming_immunisations_30d: 2, visits_today: 3,
  overdue_immunisations: [{ id: 'v1', student_id: 's1', student_name: 'Asha Rao', class: 'Grade 5 A', vaccine_name: 'MMR', dose_number: 2, due_date: '2026-01-01', days_overdue: 9 }],
  visits_parent_not_informed: [{ id: 'k1', student_id: 's2', student_name: 'Ravi K', class: '', visited_at: '2026-01-10T09:00:00Z', complaint: 'Headache', action_taken: '', parent_informed: false }],
  recent_visits: [],
}

function renderDesk() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><NurseDesk /></QueryClientProvider>)
}

describe('NurseDesk', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('lists overdue immunisations and parents still to inform', async () => {
    vi.spyOn(nurseApi, 'dashboard').mockResolvedValue(data)
    renderDesk()
    expect(await screen.findByText('MMR')).toBeTruthy()
    expect(screen.getByText(/9 days overdue/)).toBeTruthy()
    expect(screen.getByText(/Headache/)).toBeTruthy()
  })

  it('marks a parent as informed', async () => {
    vi.spyOn(nurseApi, 'dashboard').mockResolvedValue(data)
    const mark = vi.spyOn(nurseApi, 'markParentInformed').mockResolvedValue({})
    renderDesk()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark parent informed' }))
    await waitFor(() => expect(mark).toHaveBeenCalledWith('s2', 'k1'))
  })

  it('searches students only after two characters', async () => {
    vi.spyOn(nurseApi, 'dashboard').mockResolvedValue({ ...data, overdue_immunisations: [], overdue_count: 0 })
    const lookup = vi.spyOn(nurseApi, 'lookup').mockResolvedValue([{ id: 's9', name: 'Meera Joshi', admission_number: 'A9', class: 'Grade 2 B' }])
    renderDesk()
    const box = await screen.findByPlaceholderText('Name or admission number')
    await userEvent.type(box, 'M')
    expect(lookup).not.toHaveBeenCalled()
    await userEvent.type(box, 'e')
    expect(await screen.findByText(/Meera Joshi/)).toBeTruthy()
    expect(screen.getByText('Open health page').getAttribute('href')).toBe('/admin/students/$studentId/health')
  })

  it('shows an error state with retry when the dashboard fails', async () => {
    vi.spyOn(nurseApi, 'dashboard').mockRejectedValue(new Error('boom'))
    renderDesk()
    expect(await screen.findByText('Could not load the nurse dashboard.')).toBeTruthy()
  })
})
