import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SchoolsPage } from './SchoolsPage'
import type { SchoolRow } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)

const api = vi.hoisted(() => ({ schools: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, schools: api.schools } }
})

const row = (over: Partial<SchoolRow> = {}): SchoolRow => ({
  id: 's1', name: 'Sunrise Public School', slug: 'sunrise', city: 'Raipur', state: 'CG', email: 'a@k.in', is_active: true,
  created_at: '2026-12-01T00:00:00Z', students: 420, last_admin_login: '2026-12-15T08:00:00Z',
  subscription: { plan: 'Standard', status: 'trial', trial_end: '2026-12-30', start: '2026-12-01', end: '2027-12-01', custom_price: null }, ...over,
})

describe('SchoolsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.schools.mockResolvedValue({ count: 1, next: null, previous: null, results: [row()] })
  })

  it('lists each school with plan, state, student count and the admin\'s last sign-in, linking to its page', async () => {
    renderWithClient(<SchoolsPage />)
    const li = await screen.findByTestId('school-row')
    expect(li.textContent).toMatch(/Sunrise Public School/)
    expect(li.textContent).toMatch(/Raipur · sunrise/)
    expect(li.textContent).toMatch(/Standard · Trial/)
    expect(li.textContent).toMatch(/420 students/)
    expect((within(li).getByRole('link') as HTMLAnchorElement).getAttribute('href')).toBe('/platform/schools/s1')
  })

  it('shows "never" for a school whose admin has not signed in, and "No plan yet" without a plan', async () => {
    api.schools.mockResolvedValue({ count: 1, next: null, previous: null, results: [row({ last_admin_login: null, subscription: null, students: 1 })] })
    renderWithClient(<SchoolsPage />)
    const li = await screen.findByTestId('school-row')
    expect(li.textContent).toMatch(/admin last signed in: never/)
    expect(li.textContent).toMatch(/No plan yet/)
    expect(li.textContent).toMatch(/1 student\b/)
  })

  it('sends the search and the state to the API', async () => {
    const user = userEvent.setup()
    renderWithClient(<SchoolsPage />)
    await screen.findByTestId('school-row')
    await user.selectOptions(screen.getByLabelText('Plan state'), 'trial')
    await waitFor(() => expect(api.schools).toHaveBeenLastCalledWith({ state: 'trial', page: 1 }))
    await user.type(screen.getByLabelText('Search'), 'sun')
    await waitFor(() => expect(api.schools).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'sun', state: 'trial', page: 1 })))
  })

  it('pages, and says so when nothing matches or loading fails', async () => {
    api.schools.mockResolvedValue({ count: 60, next: 'x', previous: null, results: [row()] })
    const user = userEvent.setup()
    const { unmount } = renderWithClient(<SchoolsPage />)
    await screen.findByTestId('school-row')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(api.schools).toHaveBeenLastCalledWith({ page: 2 }))
    unmount()
    api.schools.mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    const second = renderWithClient(<SchoolsPage />)
    expect(await screen.findByText('No school matches.')).toBeTruthy()
    second.unmount()
    api.schools.mockRejectedValue(new Error('x'))
    renderWithClient(<SchoolsPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the schools/)
  })
})
