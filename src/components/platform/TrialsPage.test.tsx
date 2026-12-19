import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TrialsPage } from './TrialsPage'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({ trials: vi.fn(), extendTrial: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: { role: 'sales', everything: false, capabilities: ['demos.read', 'demos.write'] } as unknown } }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const ROWS = [
  { id: 's1', name: 'Sooner School', city: 'Korba', plan: 'Standard', trial_end: '2026-12-21', days_left: 2, students: 120 },
  { id: 's2', name: 'Later School', city: 'Raipur', plan: 'Standard', trial_end: '2027-01-10', days_left: 22, students: 1 },
  { id: 's3', name: 'Ended School', city: '', plan: 'Standard', trial_end: '2026-12-10', days_left: -9, students: 0 },
]

describe('TrialsPage', () => {
  beforeEach(() => { vi.clearAllMocks(); api.trials.mockResolvedValue({ results: ROWS }) })

  it('lists trials with days left, and marks the ones about to end', async () => {
    renderWithClient(<TrialsPage />)
    const rows = await screen.findAllByTestId('trial-row')
    expect(rows).toHaveLength(3)
    expect(rows[0].textContent).toMatch(/Sooner School/)
    expect(rows[0].textContent).toMatch(/Korba · Standard · 120 students/)
    expect(within(rows[0]).getByTestId('trial-left').textContent).toBe('2 days left')
    expect(within(rows[0]).getByTestId('trial-left').className).toMatch(/red/)
    expect(within(rows[1]).getByTestId('trial-left').textContent).toBe('22 days left')
    expect(rows[1].textContent).toMatch(/1 student(?!s)/)
    expect(within(rows[2]).getByTestId('trial-left').textContent).toBe('ended 9 days ago')
    expect((within(rows[0]).getByRole('link', { name: 'Sooner School' }) as HTMLAnchorElement).getAttribute('href')).toBe('/platform/schools/s1')
  })

  it('extends a trial by the chosen number of days', async () => {
    api.extendTrial.mockResolvedValue({ id: 's1', trial_end: '2027-01-04' })
    const user = userEvent.setup()
    renderWithClient(<TrialsPage />)
    const row = (await screen.findAllByTestId('trial-row'))[0]
    await user.selectOptions(within(row).getByLabelText('Days to add'), '14')
    await user.click(within(row).getByRole('button', { name: 'Extend trial' }))
    await waitFor(() => expect(api.extendTrial).toHaveBeenCalledWith('s1', 14))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Trial extended.'))
  })

  it('shows the server reason when it refuses', async () => {
    api.extendTrial.mockRejectedValue(apiError(400, { detail: 'Only a school on trial can be given more days.' }))
    const user = userEvent.setup()
    renderWithClient(<TrialsPage />)
    await user.click(within((await screen.findAllByTestId('trial-row'))[1]).getByRole('button', { name: 'Extend trial' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Only a school on trial can be given more days.'))
  })

  it('offers no extension to a role that may only look, and handles empty and failure', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['demos.read'] } }
    const first = renderWithClient(<TrialsPage />)
    await screen.findAllByTestId('trial-row')
    expect(screen.queryByRole('button', { name: 'Extend trial' })).toBeNull()
    first.unmount()
    api.trials.mockResolvedValue({ results: [] })
    const second = renderWithClient(<TrialsPage />)
    expect(await screen.findByText('No school is on trial.')).toBeTruthy()
    second.unmount()
    api.trials.mockRejectedValue(new Error('x'))
    renderWithClient(<TrialsPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the trials/)
  })
})
