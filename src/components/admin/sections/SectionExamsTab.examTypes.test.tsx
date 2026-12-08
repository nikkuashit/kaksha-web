import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SectionExamsTab } from './SectionExamsTab'
import type { Section } from '../../../services/api/academicsApi'

const examTypes = [{ id: 'et1', name: 'Mid Term' }, { id: 'et2', name: 'Final' }]
let modalExamTypes: unknown[] | undefined

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../../hooks/useExams', () => ({
  // the real hook resolves to an already-unwrapped array
  useExamTypes: () => ({ data: examTypes }),
  useExams: () => ({ data: { results: [{ id: 'e1', name: 'Unit test', exam_type: 'et1' }] }, isLoading: false }),
  useCreateExam: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock('../exams/ExamModal', () => ({
  ExamModal: (p: { examTypes: unknown[] }) => { modalExamTypes = p.examTypes; return <div data-testid="modal" /> },
}))
vi.mock('../../../services/api/academicsApi', () => ({
  academicsService: {
    getGrade: vi.fn().mockResolvedValue({ subjects: [] }),
    getSections: vi.fn().mockResolvedValue({ results: [] }),
    getGrades: vi.fn().mockResolvedValue({ results: [] }),
    getAcademicYears: vi.fn().mockResolvedValue({ results: [] }),
  },
}))

describe('SectionExamsTab exam types', () => {
  it('uses the unwrapped exam-type array for the filter and the create modal', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SectionExamsTab section={{ id: 's1', grade: 'g1' } as unknown as Section} />
      </QueryClientProvider>,
    )
    expect(screen.getByText('Mid Term')).toBeTruthy()
    expect(screen.getByText('Final')).toBeTruthy()
    fireEvent.click(screen.getByText(/create exam|add exam|new exam/i))
    await waitFor(() => expect(screen.getByTestId('modal')).toBeTruthy())
    expect(modalExamTypes).toEqual(examTypes)
  })
})
