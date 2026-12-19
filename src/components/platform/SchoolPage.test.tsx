import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { SchoolPage } from './SchoolPage'
import type { SchoolDetail } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('@tanstack/react-router', async () => (await import('../../test/routerMock')).routerMock)
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ school: vi.fn(), setFeatures: vi.fn(), resetSchoolAdmin: vi.fn(), startLookIn: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: undefined as unknown } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const SCHOOL: SchoolDetail = {
  id: 's1', name: 'Sunrise Public School', slug: 'sunrise', email: 'a@k.in', phone: '', city: 'Raipur', state: 'CG', is_active: true,
  created_at: '2026-12-01T00:00:00Z', group: '',
  subscription: { plan: 'Standard', status: 'trial', trial_end: '2026-12-30', start: '2026-12-01', end: '2027-12-01', custom_price: null },
  counts: { students: 420, staff: 30, admins: 1 },
  admins: [{ user_id: 7, name: 'Asha Verma', username: 'principal', email: 'p@k.in', is_active: true, last_login: null, must_change_password: false }],
  health: { hub_enabled: false, admins_never_signed_in: 1, last_admin_login: null },
  features: { transport: true, hr: false }, feature_overrides: { hr: false },
}
const SUPPORT = { data: { role: 'support', everything: false, capabilities: ['schools.read_basic', 'schools.health', 'features.write', 'users.reset_password', 'lookin.request'] } }
const SALES = { data: { role: 'sales', everything: false, capabilities: ['schools.read_basic'] } }

describe('SchoolPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    me.value = SUPPORT
    api.school.mockResolvedValue(SCHOOL)
  })

  it('shows plan, people as counts only, health and the administrators', async () => {
    renderWithClient(<SchoolPage id="s1" />)
    expect(await screen.findByRole('heading', { name: 'Sunrise Public School' })).toBeTruthy()
    expect(screen.getByTestId('sc-plan-name').textContent).toBe('Standard')
    expect(screen.getByTestId('sc-students').textContent).toBe('420')
    expect(screen.getByTestId('sc-hub').textContent).toBe('Off')
    expect(screen.getByText('Only counts are shown here.')).toBeTruthy()
    expect(within(screen.getByTestId('school-admin')).getByText(/last sign-in: never/)).toBeTruthy()
  })

  it('hides health, switches and the reset button from a role that may not use them', async () => {
    me.value = SALES
    api.school.mockResolvedValue({ ...SCHOOL, health: undefined, features: undefined, feature_overrides: undefined })
    renderWithClient(<SchoolPage id="s1" />)
    await screen.findByTestId('sc-plan-name')
    expect(screen.queryByTestId('sc-hub')).toBeNull()
    expect(screen.queryByText('Add-on switches')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reset password' })).toBeNull()
  })

  it('switches a module off for this school, and goes back to the plan\'s setting', async () => {
    api.setFeatures.mockResolvedValue({ features: {}, feature_overrides: {} })
    const user = userEvent.setup()
    renderWithClient(<SchoolPage id="s1" />)
    const row = await screen.findByTestId('feature-transport')
    await user.click(within(row).getByRole('checkbox'))
    await waitFor(() => expect(api.setFeatures).toHaveBeenCalledWith('s1', { transport: false }))
    await user.click(within(screen.getByTestId('feature-hr')).getByRole('button', { name: "use the plan's setting" }))
    await waitFor(() => expect(api.setFeatures).toHaveBeenLastCalledWith('s1', { hr: null }))
    expect(within(screen.getByTestId('feature-hr')).getByText('set for this school')).toBeTruthy()
  })

  it('lets a role without the switch right look but not touch', async () => {
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['schools.read_basic'] } }
    renderWithClient(<SchoolPage id="s1" />)
    const box = within(await screen.findByTestId('feature-transport')).getByRole('checkbox') as HTMLInputElement
    expect(box.disabled).toBe(true)
  })

  it('asks before resetting an admin password, then shows the temporary password once', async () => {
    api.resetSchoolAdmin.mockResolvedValue({ username: 'principal', temporary_password: 'Abcd1234Efgh5678' })
    const user = userEvent.setup()
    renderWithClient(<SchoolPage id="s1" />)
    await user.click(await screen.findByRole('button', { name: 'Reset password' }))
    expect(await screen.findByText('Reset the password of Asha Verma?')).toBeTruthy()
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reset password' }))
    expect((await screen.findByTestId('temporary-password')).textContent).toBe('Abcd1234Efgh5678')
    expect(api.resetSchoolAdmin).toHaveBeenCalledWith('s1', 7)
    await user.click(screen.getByRole('button', { name: 'I have noted it' }))
    expect(screen.queryByText('Abcd1234Efgh5678')).toBeNull()
  })

  it('shows the server reason when a reset or a switch is refused', async () => {
    api.resetSchoolAdmin.mockRejectedValue(apiError(404, { detail: 'That person is not an administrator of this school.' }))
    api.setFeatures.mockRejectedValue(apiError(400, { features: ['Unknown feature(s): x'] }))
    const user = userEvent.setup()
    renderWithClient(<SchoolPage id="s1" />)
    await user.click(await screen.findByRole('button', { name: 'Reset password' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Reset password' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/not an administrator/)
    await user.click(within(screen.getByTestId('feature-transport')).getByRole('checkbox'))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unknown feature(s): x'))
  })

  it('says so when the school cannot be loaded', async () => {
    api.school.mockRejectedValue(new Error('x'))
    renderWithClient(<SchoolPage id="nope" />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load this school/)
  })

  it('starts a look-in only with a written reason, remembers it and opens the school console', async () => {
    api.startLookIn.mockResolvedValue({ id: 1, school: { id: 's1', name: 'Sunrise Public School', slug: 'sunrise' }, reason: 'Fee report is blank', started_at: 'x', expires_at: new Date(Date.now() + 1_800_000).toISOString() })
    const assign = vi.fn()
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true })
    localStorage.setItem('userRole', 'platform_staff')
    const user = userEvent.setup()
    renderWithClient(<SchoolPage id="s1" />)
    await user.click(await screen.findByRole('button', { name: 'Look in (read-only)' }))
    const go = screen.getByRole('button', { name: 'Start looking in' }) as HTMLButtonElement
    expect(go.disabled).toBe(true)
    await user.type(screen.getByLabelText(/Why do you need to look/), 'short')
    expect(go.disabled).toBe(true)
    await user.type(screen.getByLabelText(/Why do you need to look/), ' but now long enough')
    await user.click(go)
    await waitFor(() => expect(api.startLookIn).toHaveBeenCalledWith('s1', 'short but now long enough'))
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/admin'))
    expect(JSON.parse(localStorage.getItem('platform_lookin') ?? '{}').slug).toBe('sunrise')
  })

  it('shows the server reason when a look-in is refused, and offers it only to roles that may', async () => {
    api.startLookIn.mockRejectedValue(apiError(400, { reason: ['This school is switched off.'] }))
    const user = userEvent.setup()
    const first = renderWithClient(<SchoolPage id="s1" />)
    await user.click(await screen.findByRole('button', { name: 'Look in (read-only)' }))
    await user.type(screen.getByLabelText(/Why do you need to look/), 'a perfectly good reason')
    await user.click(screen.getByRole('button', { name: 'Start looking in' }))
    expect((await screen.findAllByRole('alert'))[0].textContent).toMatch(/switched off/)
    first.unmount()
    me.value = SALES
    api.school.mockResolvedValue({ ...SCHOOL, health: undefined, features: undefined, feature_overrides: undefined })
    renderWithClient(<SchoolPage id="s1" />)
    await screen.findByTestId('sc-plan-name')
    expect(screen.queryByRole('button', { name: 'Look in (read-only)' })).toBeNull()
  })
})
