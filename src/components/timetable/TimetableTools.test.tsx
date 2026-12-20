/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { MatrixPage } from './MatrixPage'
import { LocatePage } from './LocatePage'
import { timetableToolsApi, type Located, type Matrix } from '../../services/api/timetableToolsApi'
import { apiError } from '../identity/identityTestUtils'

const search = vi.hoisted(() => ({ results: [] as unknown[] }))
vi.mock('../../services/api/timetableToolsApi', () => ({ timetableToolsApi: { matrix: vi.fn(), locate: vi.fn() } }))
vi.mock('../../hooks/useGlobalSearch', () => ({ useGlobalSearch: () => ({ results: search.results, isLoading: false, isError: false }) }))

const api = vi.mocked(timetableToolsApi)

const MATRIX: Matrix = {
  template: { id: 't', name: 'Default' }, day: 2, day_name: 'Wednesday', date: '2026-12-16', week: false,
  periods: [
    { id: 'p1', name: 'Period 1', start: '09:00', end: '09:45', type: 'regular' },
    { id: 'b', name: 'Break', start: '09:45', end: '10:00', type: 'break' },
    { id: 'p2', name: 'Period 2', start: '10:00', end: '10:45', type: 'regular' },
  ],
  teachers: [
    { id: 'e1', name: 'Mr Rao', employee_code: 'E1', load: 1, free_periods: 1, cells: { p1: { entry_id: 'x', section: 'Class 5-A', section_id: 'a', subject: 'Maths', room: 'Lab 1' } } },
    { id: 'e2', name: 'Ms Das', employee_code: 'E2', load: 2, free_periods: 0, cells: {
      p1: { entry_id: 'y', section: 'Class 5-B', section_id: 'b', subject: 'Science', room: '13', clash: true },
      p2: { entry_id: 'z', section: 'Class 5-A', section_id: 'a', subject: 'Science', room: '12', covering_for: 'Mr Rao' } } },
  ],
  clashes: [{ teacher_id: 'e2', teacher: 'Ms Das', day: 2, period_id: 'p1', sections: ['Class 5-B', 'Class 5-C'] }],
  unassigned: [{ section: 'Class 5-B', subject: 'Art', period_id: 'p2', day: 2 }],
  free_by_period: { p1: [], p2: ['Mr Rao'] },
}

function show(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('MatrixPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows teachers against the teaching periods only, with clash, cover, free and unassigned', async () => {
    api.matrix.mockResolvedValue(MATRIX)
    show(<MatrixPage />)
    const rows = await screen.findAllByTestId('matrix-row')
    expect(rows).toHaveLength(2)
    expect(screen.queryByText(/Break 09:45/)).toBeNull()                                   // breaks are not columns
    expect(within(rows[0]).getByTestId('cell-lesson').textContent).toMatch(/Class 5-A.*Maths · Lab 1/)
    expect(within(rows[0]).getByTestId('cell-free')).toBeTruthy()
    expect(within(rows[1]).getByTestId('cell-clash').textContent).toMatch(/Clash/)
    expect(rows[1].textContent).toMatch(/Covering for Mr Rao/)
    expect(screen.getByTestId('clash-list').textContent).toBe('Ms Das has Class 5-B, Class 5-C at the same time in Period 1 on Wednesday.')
    expect(screen.getByTestId('free-list').textContent).toMatch(/Period 1: Nobody.*Period 2: Mr Rao/)
    expect(screen.getByTestId('unassigned-list').textContent).toMatch(/Class 5-B, Art, Period 2/)
  })

  it('asks for another day and for the whole week', async () => {
    api.matrix.mockResolvedValue(MATRIX)
    const user = userEvent.setup()
    show(<MatrixPage />)
    await screen.findAllByTestId('matrix-row')
    await user.selectOptions(screen.getByLabelText('Day'), '4')
    await waitFor(() => expect(api.matrix).toHaveBeenLastCalledWith({ day: 4, week: false }))
    api.matrix.mockResolvedValue({ ...MATRIX, week: true, teachers: [{ ...MATRIX.teachers[0], cells: { '2:p1': MATRIX.teachers[0].cells.p1 } }] })
    await user.click(screen.getByLabelText('Show the whole week'))
    await waitFor(() => expect(api.matrix).toHaveBeenLastCalledWith({ day: 4, week: true }))
    expect(await screen.findByText(/Wednesday Period 1/)).toBeTruthy()
    expect((screen.getByLabelText('Day') as HTMLSelectElement).disabled).toBe(true)
  })

  it('says so when there is no timetable, no teacher, or the load fails', async () => {
    api.matrix.mockResolvedValueOnce({ ...MATRIX, template: null, teachers: [] })
    const first = show(<MatrixPage />)
    expect(await screen.findByText('No timetable is set up yet.')).toBeTruthy()
    first.unmount()
    api.matrix.mockRejectedValueOnce(new Error('x'))
    show(<MatrixPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the timetable/)
  })
})

const LOCATED: Located = {
  student: { id: 's1', name: 'Asha Rao', admission_number: 'A1', section: 'Class 5-A' },
  now: { local_time: '10:15', date: '2026-12-16', weekday: 2, timezone: 'Asia/Kolkata', kind: 'regular', period: { name: 'Period 2', start: '10:00', end: '10:45' } },
  expected: { section: 'Class 5-A', subject: 'Science', teacher: 'Ms Das', room: '12', note: '' },
  attendance: { today_status: 'present', period_status: null, on_leave: false },
  bus: { on_bus: true, last_status: 'boarded', route: 'North', trip_type: 'pickup' },
  alerts: [{ severity: 'critical', title: 'Do not release', summary: 'Only the father may collect' }],
  summary: 'Asha Rao should be in Science in Class 5-A room 12 with Ms Das (Period 2, 10:00 to 10:45). Marked present today.',
}

describe('LocatePage', () => {
  beforeEach(() => { vi.clearAllMocks(); search.results = [] })

  it('opens a student straight from a link and leads with the plain sentence and the safety alerts', async () => {
    api.locate.mockResolvedValue(LOCATED)
    show(<LocatePage initialStudentId="s1" />)
    expect((await screen.findByTestId('locate-summary')).textContent).toBe(LOCATED.summary)
    expect(api.locate).toHaveBeenCalledWith('s1')
    expect(screen.getByTestId('locate-alerts').textContent).toMatch(/Do not release.*Only the father may collect/)
    expect(screen.getByTestId('locate-attendance').textContent).toBe('Present')
    expect(screen.getByTestId('locate-bus').textContent).toBe('On the bus (North)')
    expect(screen.getByText('Each lookup is recorded in the audit log.')).toBeTruthy()
  })

  it('finds a student by name, then looks them up', async () => {
    search.results = [{ type: 'student', id: 's2', title: 'Bala Nair', subtitle: 'Class 5-B', badge: '', url: null, active: true }]
    api.locate.mockResolvedValue({ ...LOCATED, bus: null, alerts: [], attendance: { today_status: 'not_marked', period_status: null, on_leave: true } })
    const user = userEvent.setup()
    show(<LocatePage />)
    expect(api.locate).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('Find a student'), 'Bala')
    await user.click(within(screen.getByTestId('locate-results')).getByRole('button', { name: /Bala Nair/ }))
    await waitFor(() => expect(api.locate).toHaveBeenCalledWith('s2'))
    expect((await screen.findByTestId('locate-attendance')).textContent).toBe('Not marked yet · On approved leave')
    expect(screen.queryByTestId('locate-bus')).toBeNull()
    expect(screen.queryByTestId('locate-alerts')).toBeNull()
  })

  it("shows the server's reason when the lookup is refused", async () => {
    api.locate.mockRejectedValue(apiError(404, { detail: 'Student not found.' }))
    show(<LocatePage initialStudentId="zzz" />)
    expect((await screen.findByRole('alert')).textContent).toBe('Student not found.')
  })
})
