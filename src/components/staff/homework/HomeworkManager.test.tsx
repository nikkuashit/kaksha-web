import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HomeworkManager } from './HomeworkManager'
import * as api from '@/services/api/homeworkApi'

vi.mock('@/services/api/homeworkApi', async (orig) => ({
  ...(await orig<typeof import('@/services/api/homeworkApi')>()),
  listHomework: vi.fn(),
  getHomeworkOptions: vi.fn(),
  getRoster: vi.fn(),
  createHomework: vi.fn(),
  gradeSubmission: vi.fn(),
  deleteHomework: vi.fn(),
}))

const hw = (o: Partial<api.Homework> = {}): api.Homework => ({
  id: 'h1', title: 'Fractions', description: 'Do ex 4', subject: { id: 'u1', name: 'Maths', code: 'M' },
  section: { id: 's1', name: 'Grade 5 A' }, teacher_name: 'T', assigned_date: '2030-01-01', due_date: '2030-01-05',
  priority: 'medium', attachment_url: null, attachment_name: '', is_active: true, status: 'open',
  submitted_count: 2, total_students: 3, graded_count: 0, can_edit: true, created_at: '', ...o,
})

const renderIt = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <HomeworkManager />
  </QueryClientProvider>,
)

describe('HomeworkManager', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.getHomeworkOptions).mockResolvedValue({
      sections: [{ id: 's1', name: 'Grade 5 A', subject_ids: ['u1'] }],
      subjects: [{ id: 'u1', name: 'Maths' }],
    })
  })

  it('shows loading then the real assignments with submitted x of y', async () => {
    vi.mocked(api.listHomework).mockResolvedValue({ count: 1, next: null, previous: null, results: [hw()] })
    renderIt()
    expect(screen.getByLabelText('Loading assignments')).toBeTruthy()
    expect(await screen.findByText('Fractions')).toBeTruthy()
    expect(screen.getByText('2 of 3')).toBeTruthy()
  })

  it('shows the empty state', async () => {
    vi.mocked(api.listHomework).mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    renderIt()
    expect(await screen.findByText('No assignments yet')).toBeTruthy()
  })

  it('shows an error state with retry', async () => {
    vi.mocked(api.listHomework).mockRejectedValueOnce(new Error('boom'))
    renderIt()
    expect(await screen.findByRole('alert')).toBeTruthy()
    vi.mocked(api.listHomework).mockResolvedValue({ count: 1, next: null, previous: null, results: [hw()] })
    await userEvent.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText('Fractions')).toBeTruthy()
  })

  it('creates an assignment limited to taught class/subject', async () => {
    vi.mocked(api.listHomework).mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    vi.mocked(api.createHomework).mockResolvedValue(hw())
    const user = userEvent.setup()
    renderIt()
    await screen.findByText('No assignments yet')
    await user.click(screen.getAllByRole('button', { name: /new assignment/i })[0])
    await user.type(await screen.findByLabelText('Title'), 'Fractions')
    await user.selectOptions(screen.getByLabelText('Class'), 's1')
    await user.selectOptions(screen.getByLabelText('Subject'), 'u1')
    await user.type(screen.getByLabelText('Due date'), '2099-01-05')
    await user.click(screen.getByRole('button', { name: 'Create assignment' }))
    await waitFor(() => expect(api.createHomework).toHaveBeenCalled())
    expect(vi.mocked(api.createHomework).mock.calls[0][0]).toMatchObject({
      title: 'Fractions', section: 's1', subject: 'u1', due_date: '2099-01-05',
    })
  })

  it('opens the roster and grades a submission', async () => {
    vi.mocked(api.listHomework).mockResolvedValue({ count: 1, next: null, previous: null, results: [hw()] })
    vi.mocked(api.getRoster).mockResolvedValue({
      homework: hw(),
      summary: { total: 2, submitted: 1, late: 0, not_submitted: 1, graded: 0, submitted_total: 1 },
      students: [
        { student_id: 'a', name: 'Asha Rao', roll_number: '1', admission_number: 'A1', status: 'submitted', submission_id: 'sub1',
          submitted_at: '2030-01-02T10:00:00Z', file_url: null, submission_text: '', marks_obtained: null, max_marks: null,
          teacher_feedback: '', graded_at: null },
        { student_id: 'b', name: 'Ben Roy', roll_number: '2', admission_number: 'A2', status: 'not_submitted', submission_id: null,
          submitted_at: null, file_url: null, submission_text: '', marks_obtained: null, max_marks: null, teacher_feedback: '', graded_at: null },
      ],
    })
    vi.mocked(api.gradeSubmission).mockResolvedValue({})
    const user = userEvent.setup()
    renderIt()
    await user.click(await screen.findByText('Fractions'))
    expect(await screen.findByText('Asha Rao')).toBeTruthy()
    expect(screen.getByText('Not submitted')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Grade' })).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Grade' }))
    await user.type(await screen.findByLabelText('Marks obtained'), '8')
    await user.type(screen.getByLabelText('Out of'), '10')
    await user.click(screen.getByRole('button', { name: 'Save grade' }))
    await waitFor(() => expect(api.gradeSubmission).toHaveBeenCalledWith('h1', 'sub1',
      { marks_obtained: 8, max_marks: 10, teacher_feedback: '' }))
  })
})
