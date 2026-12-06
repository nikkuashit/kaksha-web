/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { studentPortalApi } from '../../services/api/studentPortalApi'
import { Route as HomeRoute } from './index'
import { Route as GradesRoute } from './grades'
import { Route as AssignmentsRoute } from './assignments'
import { Route as AchievementsRoute } from './achievements'

vi.mock('../../services/api/studentPortalApi', async (orig) => {
  const actual = await orig<typeof import('../../services/api/studentPortalApi')>()
  return {
    ...actual,
    studentPortalApi: {
      getHome: vi.fn(),
      getGrades: vi.fn(),
      getAssignments: vi.fn(),
      getAchievements: vi.fn(),
      submitAssignment: vi.fn(),
    },
  }
})
vi.mock('../../components/layouts/StudentLayout', () => ({
  StudentLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { first_name: 'Ishaan' } }) }))
vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({ to, children, ...rest }: any) => <a href={to} {...rest}>{children}</a>,
  }
})

const api = vi.mocked(studentPortalApi)

/** A request that never finishes, to hold the loading state. */
function pending<T>(): Promise<T> {
  return new Promise<T>(() => undefined)
}

function renderRoute(route: { options: { component?: unknown } }) {
  const Page = route.options.component as React.ComponentType
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><Page /></QueryClientProvider>)
}

const HOME: any = {
  today: '2026-12-07', weekday: 'Monday',
  student: { id: 's', name: 'Ishaan Verma', grade_name: 'Class 9', section_name: 'Class 9', section_letter: 'A', roll_number: '2' },
  timetable_today: [{ period: 'Period 1', period_type: 'regular', start_time: '09:00', end_time: '09:45', subject: 'Maths', teacher: 'Mrs Rao', room: 'R1' }],
  attendance: { month: 'December 2026', this_month: { present: 4, absent: 1, late: 0, excused: 0, total_days: 5, percentage: 80 }, last_5_days: [{ date: '2026-12-05', status: 'present' }] },
  homework: { pending_count: 2, overdue_count: 1, next_due: [{ id: 'h1', title: 'Algebra set', subject: 'Maths', due_date: '2026-12-10', days_until_due: 3 }] },
  latest_results: [{ exam_id: 'e1', exam_name: 'HY Maths', exam_type: 'HY', subject: 'Maths', subject_code: 'M', exam_date: null, marks_obtained: 88, max_marks: 100, percentage: 88, grade: 'A2', is_absent: false, passing_marks: null, passed: null, remarks: '' }],
  announcements: [{ id: 'a1', kind: 'announcement', title: 'Sports day', summary: 'Be there', category: 'event', priority: 'medium', date: '2026-12-06' }],
  next_exam: null,
}
const EMPTY_HOME: any = {
  ...HOME, timetable_today: [], attendance: { month: 'December 2026', this_month: { present: 0, absent: 0, late: 0, excused: 0, total_days: 0, percentage: null }, last_5_days: [] },
  homework: { pending_count: 0, overdue_count: 0, next_due: [] }, latest_results: [], announcements: [],
}

describe('student home', () => {
  beforeEach(() => vi.clearAllMocks())
  it('shows a skeleton while loading', () => {
    api.getHome.mockReturnValue(pending())
    renderRoute(HomeRoute as any)
    expect(screen.getByTestId('portal-skeleton')).toBeTruthy()
  })
  it('shows real data', async () => {
    api.getHome.mockResolvedValue(HOME)
    renderRoute(HomeRoute as any)
    expect(await screen.findByText('Algebra set')).toBeTruthy()
    expect(screen.getByText('Sports day')).toBeTruthy()
    expect(screen.getByText('80%')).toBeTruthy()
    expect(screen.getByText('Mrs Rao - R1')).toBeTruthy()
    expect(screen.getByText('No exam scheduled')).toBeTruthy()
  })
  it('shows empty states, never invented numbers', async () => {
    api.getHome.mockResolvedValue(EMPTY_HOME)
    renderRoute(HomeRoute as any)
    expect(await screen.findByText('No classes scheduled for today.')).toBeTruthy()
    expect(screen.getByText('No results have been published yet.')).toBeTruthy()
    expect(screen.getByText('No announcements right now.')).toBeTruthy()
    expect(screen.getByText('No attendance recorded yet')).toBeTruthy()
  })
  it('shows an error with retry', async () => {
    api.getHome.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(HOME)
    renderRoute(HomeRoute as any)
    await userEvent.click(await screen.findByRole('button', { name: /retry/i }))
    expect(await screen.findByText('Algebra set')).toBeTruthy()
  })
})

const GRADES: any = {
  count: 1, page: 1, page_size: 10, note: '',
  exams: [{
    exam_type: { id: 't', name: 'Half Yearly', code: 'HY' }, academic_year: '2026-27', exam_date: '2026-11-20',
    subjects: [{ exam_id: 'e1', exam_name: 'HY Maths', exam_type: 'Half Yearly', subject: 'Maths', subject_code: 'M', exam_date: '2026-11-20', marks_obtained: 91, max_marks: 100, percentage: 91, grade: 'A1', is_absent: false, passing_marks: 33, passed: true, remarks: '' }],
    result: { total_marks_obtained: 91, total_max_marks: 100, percentage: 91, grade: 'A1', rank: 2, published_at: null },
  }],
  subject_averages: [{ subject: 'Maths', average: 91, exams_count: 1 }],
  overall_average: 91,
}

describe('student grades', () => {
  beforeEach(() => vi.clearAllMocks())
  it('loading, data, empty and error', async () => {
    api.getGrades.mockReturnValue(pending())
    const first = renderRoute(GradesRoute as any)
    expect(screen.getByTestId('portal-skeleton')).toBeTruthy()
    first.unmount()

    api.getGrades.mockResolvedValue(GRADES)
    const second = renderRoute(GradesRoute as any)
    expect(await screen.findByText('Half Yearly')).toBeTruthy()
    expect(screen.getByText('Rank 2')).toBeTruthy()
    expect(screen.getByText('91/100')).toBeTruthy()
    second.unmount()

    api.getGrades.mockResolvedValue({ ...GRADES, count: 0, exams: [], subject_averages: [], overall_average: null })
    const third = renderRoute(GradesRoute as any)
    expect(await screen.findByText('No results published yet')).toBeTruthy()
    third.unmount()

    api.getGrades.mockRejectedValue(new Error('x'))
    renderRoute(GradesRoute as any)
    expect(await screen.findByRole('button', { name: /retry/i })).toBeTruthy()
  })
})

const ASSIGN = (over: any = {}): any => ({
  count: 2, page: 1, page_size: 20, submissions_enabled: true,
  summary: { pending: 1, submitted: 0, late: 0, graded: 1, overdue: 0, total: 2 },
  submission_rules: { max_file_mb: 10, allowed_extensions: ['.pdf'], max_text_length: 5000, late_submissions_allowed: true, note: 'One submission per assignment.' },
  results: [
    { id: 'p1', title: 'Pending HW', description: 'do it', subject: 'Maths', teacher: 'Mrs Rao', priority: 'medium', assigned_date: '2026-12-01', due_date: '2026-12-10', days_until_due: 3, is_overdue: false, status: 'pending', attachment_url: null, submission: null, grade: null, can_submit: true },
    { id: 'g1', title: 'Graded HW', description: '', subject: 'Science', teacher: '', priority: 'medium', assigned_date: '2026-11-01', due_date: '2026-11-05', days_until_due: -30, is_overdue: false, status: 'graded', attachment_url: null, submission: { id: 's', status: 'submitted', submitted_at: null, is_late: false, text: 'my work', file_name: null, file_url: null }, grade: { marks_obtained: 9, max_marks: 10, percentage: 90, feedback: 'Great job', graded_at: null }, can_submit: false },
  ],
  ...over,
})

describe('student assignments', () => {
  beforeEach(() => vi.clearAllMocks())
  it('loading, error, empty', async () => {
    api.getAssignments.mockReturnValue(pending())
    const a = renderRoute(AssignmentsRoute as any)
    expect(screen.getByTestId('portal-skeleton')).toBeTruthy()
    a.unmount()
    api.getAssignments.mockRejectedValue(new Error('x'))
    const b = renderRoute(AssignmentsRoute as any)
    expect(await screen.findByRole('button', { name: /retry/i })).toBeTruthy()
    b.unmount()
    api.getAssignments.mockResolvedValue(ASSIGN({ count: 0, results: [], summary: { pending: 0, submitted: 0, late: 0, graded: 0, overdue: 0, total: 0 } }))
    renderRoute(AssignmentsRoute as any)
    expect(await screen.findByText('No assignments yet')).toBeTruthy()
  })

  it('lists work with grades and lets the student submit', async () => {
    api.getAssignments.mockResolvedValue(ASSIGN())
    api.submitAssignment.mockResolvedValue({} as any)
    renderRoute(AssignmentsRoute as any)
    expect(await screen.findByText('Pending HW')).toBeTruthy()
    expect(screen.getByText('Great job', { exact: false })).toBeTruthy()
    expect(screen.getByText('Marks: 9/10 (90%)')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Submit work' })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Submit work' }))
    const submit = screen.getByRole('button', { name: 'Submit assignment' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    await userEvent.type(screen.getByLabelText('Your answer'), 'my answer')
    await userEvent.click(submit)
    expect(api.submitAssignment).toHaveBeenCalledWith('p1', { text: 'my answer', file: null })
  })

  it('hides the submit button when submissions are off', async () => {
    api.getAssignments.mockResolvedValue(ASSIGN({ submissions_enabled: false }))
    renderRoute(AssignmentsRoute as any)
    await screen.findByText('Pending HW')
    expect(screen.queryByRole('button', { name: 'Submit work' })).toBeNull()
  })

  it('shows the API reason when a submit fails', async () => {
    api.getAssignments.mockResolvedValue(ASSIGN())
    api.submitAssignment.mockRejectedValue({ response: { data: { detail: 'You have already submitted this assignment.' } } })
    renderRoute(AssignmentsRoute as any)
    await userEvent.click(await screen.findByRole('button', { name: 'Submit work' }))
    await userEvent.type(screen.getByLabelText('Your answer'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Submit assignment' }))
    expect(await screen.findByText(/already submitted/)).toBeTruthy()
  })
})

describe('student achievements', () => {
  beforeEach(() => vi.clearAllMocks())
  const RULES = [{ key: 'score_90', rule: 'A mark of 90% or more in a published exam subject.' }]
  it('loading, error, empty with hint, and data', async () => {
    api.getAchievements.mockReturnValue(pending())
    const a = renderRoute(AchievementsRoute as any)
    expect(screen.getByTestId('portal-skeleton')).toBeTruthy()
    a.unmount()
    api.getAchievements.mockRejectedValue(new Error('x'))
    const b = renderRoute(AchievementsRoute as any)
    expect(await screen.findByRole('button', { name: /retry/i })).toBeTruthy()
    b.unmount()
    api.getAchievements.mockResolvedValue({ count: 0, achievements: [], hint: 'Keep going: achievements appear here.', how_it_works: RULES })
    const c = renderRoute(AchievementsRoute as any)
    expect(await screen.findByText('No achievements yet')).toBeTruthy()
    expect(screen.getByText('Keep going: achievements appear here.')).toBeTruthy()
    c.unmount()
    api.getAchievements.mockResolvedValue({
      count: 1, hint: '', how_it_works: RULES,
      achievements: [{ key: 'score_90_x', type: 'score_90', title: 'Scored 95% in Maths', description: 'd', earned_on: '2026-11-20', evidence: 'HY Maths: 95/100' }],
    })
    renderRoute(AchievementsRoute as any)
    expect(await screen.findByText('Scored 95% in Maths')).toBeTruthy()
    expect(screen.getByText('HY Maths: 95/100')).toBeTruthy()
    expect(screen.getByText(RULES[0].rule)).toBeTruthy()
  })
})
