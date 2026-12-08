import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Route } from './report-cards'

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
  useSections: () => ({ data: undefined }),
}))
vi.mock('../../hooks/useExams', () => ({
  useExams: () => ({ data: undefined }),
  useStudentReportCard: () => ({ data: undefined, isLoading: false }),
  useGenerateReportCard: () => ({ mutateAsync: vi.fn() }),
}))

describe('admin report cards stats', () => {
  it('shows school-wide student and class counts without selecting a section', () => {
    const Page = Route.options.component as React.ComponentType
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    expect(screen.getByTestId('stat-total-students').textContent).toBe('400')
    expect(screen.getByTestId('stat-active-classes').textContent).toBe('5')
  })
})
