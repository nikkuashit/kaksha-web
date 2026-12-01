import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { reportsApi } from './reportsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('teacher dashboard adapter', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps assignments, schedule, tasks, exams and performance', async () => {
    mocked.get.mockResolvedValue({
      data: {
        teacher_id: 'e1',
        teacher_name: 'Asha',
        sections: [{ id: 's1', total_students: 30 }],
        assignments: [
          { section_id: 's1', class_name: 'Class 5A', subject_name: 'Maths', total_students: 30, average_attendance: 91.5 },
          { section_id: 's2', class_name: 'Class 6', subject_name: '', total_students: 20, average_attendance: null },
        ],
        schedule: [{ period: 1, subject_name: 'Maths', class_name: 'Class 5A', time_slot: '08:00 - 09:00', room: '7', is_substitution: true }],
        tasks: [{ task_type: 'marks', description: 'Enter marks', due_date: '2026-12-01', priority: 'high', section_id: 's1', exam_id: 'x1' }],
        upcoming_exams: [{ exam_id: 'x2', exam_name: 'Unit', class_name: 'Class 5A', subject_name: 'Maths', exam_date: '2026-12-10', total_students: 30, evaluated: 0, pending: 30 }],
        recent_exams: [],
        performance_summary: { average_percentage: 72.5, pass_rate: 90, exams_considered: 2, excellent_count: 1, good_count: 2, average_count: 3, needs_improvement_count: 4 },
      },
    })
    const d = await reportsApi.dashboard.getTeacherDashboard()
    expect(mocked.get.mock.calls[0][0]).toContain('/dashboard/teacher_dashboard')
    expect(d.assigned_classes[0]).toMatchObject({ class_id: 's1', subject_name: 'Maths', average_attendance: 91.5 })
    expect(d.assigned_classes[1]).toMatchObject({ subject_name: '', average_attendance: null })
    expect(d.today_schedule[0]).toEqual({ period: 1, subject_name: 'Maths', class_name: 'Class 5A', time_slot: '08:00 - 09:00', room_number: '7', is_substitution: true })
    expect(d.pending_tasks[0]).toMatchObject({ task_type: 'marks', priority: 'high', exam_id: 'x1' })
    expect(d.upcoming_exams[0]).toMatchObject({ exam_id: 'x2', pending: 30 })
    expect(d.student_performance_summary).toMatchObject({ total_students: 30, average_percentage: 72.5, pass_rate: 90, needs_improvement_count: 4 })
  })

  it('keeps nulls and empty lists when there is no data', async () => {
    mocked.get.mockResolvedValue({ data: { teacher_name: 'Asha', performance_summary: { average_percentage: null, pass_rate: null } } })
    const d = await reportsApi.dashboard.getTeacherDashboard()
    expect(d.today_schedule).toEqual([])
    expect(d.pending_tasks).toEqual([])
    expect(d.student_performance_summary.average_percentage).toBeNull()
    expect(d.student_performance_summary.pass_rate).toBeNull()
  })
})

describe('subject analysis adapter', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps trend, performers and grade lists', async () => {
    mocked.get.mockResolvedValue({
      data: {
        results: [{ exam__subject__name: 'Maths', total_students: 4, average_percentage: 65 }],
        total_exams: 2,
        academic_year: '2025-26',
        exam_wise_trend: [{ exam_name: 'Mid', exam_date: '2025-07-01', total_students: 3, average_percentage: 53.3, average_marks: 53.3, highest_marks: 90, lowest_marks: 20, pass_percentage: 66.67 }],
        top_performers: [{ student_id: 'a', student_name: 'A', admission_number: 'X1', class_name: 'Class 5A', average_percentage: 95, exams_count: 2 }],
        weak_performers: [{ student_id: 'b', student_name: 'B', class_name: 'Class 5A', average_percentage: 20, exams_count: 1, needs_attention: true }],
        grade_wise_performance: [{ grade_name: 'Class 5', student_count: 4, average_percentage: 65, pass_percentage: 75 }],
        grade_distribution: [{ grade: 'A+', count: 2, percentage: 50 }],
      },
    })
    const r = await reportsApi.academic.getSubjectAnalysis('sub1', { exam_id: 'e1' })
    expect(mocked.get.mock.calls[0][0]).toContain('/academic-reports/subject_analysis')
    expect(r).toMatchObject({ subject_name: 'Maths', total_exams: 2, academic_year: '2025-26', overall_average: 65 })
    expect(r.exam_wise_trends[0]).toMatchObject({ exam_name: 'Mid', pass_percentage: 66.67, highest_marks: 90 })
    expect(r.top_performers[0]).toMatchObject({ student_name: 'A', average_percentage: 95 })
    expect(r.weak_performers[0]).toMatchObject({ student_name: 'B', needs_attention: true })
    expect(r.grade_wise_performance[0]).toMatchObject({ grade_name: 'Class 5', pass_percentage: 75 })
    expect(r.grade_distribution[0]).toEqual({ grade: 'A+', count: 2, percentage: 50 })
  })

  it('tolerates an older response without the new lists', async () => {
    mocked.get.mockResolvedValue({ data: { results: [] } })
    const r = await reportsApi.academic.getSubjectAnalysis('sub1')
    expect(r.exam_wise_trends).toEqual([])
    expect(r.top_performers).toEqual([])
  })
})

describe('exam results rank', () => {
  beforeEach(() => vi.resetAllMocks())

  it('uses the API rank (ties) and falls back to ordinal when absent', async () => {
    const row = (n: string, pct: number, rank?: number | null) => ({
      student_name: n, admission_number: n, subject: 'M', exam_type: 'T', max_marks: 100,
      marks_obtained: pct, percentage: pct, grade: 'A', ...(rank === undefined ? {} : { rank }),
    })
    mocked.get.mockResolvedValueOnce({ data: { results: [row('a', 90, 1), row('b', 70, 2), row('c', 70, 2)] } })
    const withRank = await reportsApi.academic.getExamResults('e1')
    expect(withRank.results.map((r) => r.rank)).toEqual([1, 2, 2])
    mocked.get.mockResolvedValueOnce({ data: { results: [row('a', 50), row('b', 90)] } })
    const without = await reportsApi.academic.getExamResults('e1')
    expect(without.results.map((r) => r.rank)).toEqual([2, 1])
  })
})

describe('staff export', () => {
  beforeEach(() => vi.resetAllMocks())

  it('posts report_type staff and names the file', async () => {
    mocked.post.mockResolvedValue({ data: new Blob(['x']) })
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:x')
    const res = await reportsApi.export.exportReport({ report_type: 'staff', format: 'excel', filters: {} })
    expect(mocked.post.mock.calls[0][0]).toContain('/export/')
    expect(mocked.post.mock.calls[0][1]).toMatchObject({ report_type: 'staff', format: 'excel' })
    expect(res.file_name).toMatch(/^staff-report-.*\.xlsx$/)
  })
})
