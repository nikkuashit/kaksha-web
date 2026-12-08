import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ClassTeacherInline } from './ClassTeacherInline'
import type { Section } from '../../../services/api/academicsApi'

const assignClassTeacher = vi.fn().mockResolvedValue({ message: 'ok' })

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../../services/api/academicsApi', () => ({
  academicsService: { assignClassTeacher: (...a: unknown[]) => assignClassTeacher(...a) },
}))
vi.mock('../../../services/api/hrApi', () => ({
  employeeApi: {
    getAll: vi.fn().mockResolvedValue([
      { id: 'emp-1', user_profile_id: 'prof-1', name: 'Asha Rao', designation_name: 'T', department_name: 'D' },
    ]),
  },
}))

describe('ClassTeacherInline', () => {
  it('assigns the UserProfile id (Section.class_teacher FK), not the EmployeeProfile id', async () => {
    const section = { id: 'sec-1' } as unknown as Section
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ClassTeacherInline section={section} onRefresh={vi.fn()} />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByText('Assign'))
    fireEvent.click(await screen.findByText('Asha Rao'))
    await waitFor(() => expect(assignClassTeacher).toHaveBeenCalled())
    expect(assignClassTeacher).toHaveBeenCalledWith('sec-1', 'prof-1')
  })
})
