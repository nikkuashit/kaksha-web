import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Route } from './report-cards'
import { examsService } from '../../services/api/examsApi'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }))
vi.mock('../../components/admin/exams', () => ({ ReportCardPreview: () => null, BulkReportCardModal: () => null }))
vi.mock('../../components/compliance/ReportCardFormatSelect', () => ({ ReportCardFormatSelect: () => null }))
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getStudentsBySection: vi.fn().mockResolvedValue([]) } }))
vi.mock('../../hooks/useAcademics', () => ({
  useAcademicYears: () => ({ data: { results: [{ id: 'y1', name: '2026-27', is_current: true }] } }),
  useGrades: () => ({
    data: { results: [
      { id: 'g1', name: 'Grade 1', student_count: 250, section_count: 3 },
      { id: 'g2', name: 'Grade 2', student_count: 150, section_count: 2 },
    ] },
  }),
  useSections: () => ({ data: { results: [{ id: 'sec1', name: 'A', full_name: 'Class 1-A' }] } }),
}))
vi.mock('../../hooks/useExams', () => ({
  useExams: () => ({ data: undefined }),
  useStudentReportCard: () => ({ data: undefined, isLoading: false }),
  useGenerateReportCard: () => ({ mutateAsync: vi.fn() }),
}))

vi.mock('../../services/api/examsApi', () => ({ examsService: { getReportCardExamTypes: vi.fn() } }))

describe('admin report cards stats', () => {
  it('shows school-wide student and class counts without selecting a section', () => {
    const Page = Route.options.component as React.ComponentType
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    expect(screen.getByTestId('stat-total-students').textContent).toBe('400')
    expect(screen.getByTestId('stat-active-classes').textContent).toBe('5')
  })

  it('offers exam TYPES for the chosen class, with how many exams are published, and says when there are none', async () => {
    const api = vi.mocked(examsService.getReportCardExamTypes)
    api.mockResolvedValueOnce([
      { id: 'ut', name: 'Unit Test', code: 'UT', exams: 5, published: 2 },
      { id: 'hy', name: 'Half-Yearly', code: 'HY', exams: 5, published: 0 },
    ])
    const user = userEvent.setup()
    const Page = Route.options.component as React.ComponentType
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    await user.selectOptions(screen.getByLabelText('Class/Grade'), 'g1')
    await user.selectOptions(screen.getByLabelText('Section'), 'sec1')
    await waitFor(() => expect(api).toHaveBeenCalledWith('sec1', 'y1'))
    expect(await screen.findByRole('option', { name: 'Unit Test (2/5 published)' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Half-Yearly (0/5 published)' })).toBeTruthy()
    expect(screen.getByLabelText('Exam type')).toBeTruthy()
  })

  it('tells the office when the class has no exams yet', async () => {
    vi.mocked(examsService.getReportCardExamTypes).mockResolvedValueOnce([])
    const user = userEvent.setup()
    const Page = Route.options.component as React.ComponentType
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    await user.selectOptions(screen.getByLabelText('Class/Grade'), 'g1')
    await user.selectOptions(screen.getByLabelText('Section'), 'sec1')
    expect(await screen.findByText(/No exams have been set up for this class yet/)).toBeTruthy()
  })
})
