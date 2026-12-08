import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SubjectsTeachersTab } from './SubjectsTeachersTab'
import type { Section } from '../../../services/api/academicsApi'

const createSubjectTeacher = vi.fn().mockResolvedValue({ id: 'st1' })

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../../services/api/academicsApi', () => ({
  academicsService: {
    getGrade: vi.fn().mockResolvedValue({ subjects: [{ id: 'sub-1', name: 'Maths', code: 'MA' }] }),
    getSubjectTeachers: vi.fn().mockResolvedValue({ results: [] }),
    createSubjectTeacher: (...a: unknown[]) => createSubjectTeacher(...a),
  },
}))
vi.mock('../../../services/api/hrApi', () => ({
  employeeApi: {
    getAll: vi.fn().mockResolvedValue([
      { id: 'emp-1', user_profile_id: 'prof-1', name: 'Asha Rao' },
      { id: 'emp-2', user_profile_id: null, name: 'No Login' },
    ]),
  },
}))

const section = { id: 'sec-1', grade: 'g1', academic_year: 'ay1' } as unknown as Section

describe('SubjectsTeachersTab teacher id', () => {
  it('lists employees and assigns the UserProfile id, not the EmployeeProfile id', async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <SubjectsTeachersTab section={section} />
      </QueryClientProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: /assign/i }))
    const select = (await screen.findByDisplayValue('Select teacher...')) as HTMLSelectElement
    await waitFor(() => expect(select.options.length).toBe(2)) // placeholder + Asha (profile-less hidden)
    expect(select.options[1].textContent).toBe('Asha Rao')
    expect(select.options[1].value).toBe('prof-1')
    fireEvent.change(select, { target: { value: 'prof-1' } })
    fireEvent.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(createSubjectTeacher).toHaveBeenCalled())
    expect(createSubjectTeacher.mock.calls[0][0].teacher).toBe('prof-1')
  })
})
