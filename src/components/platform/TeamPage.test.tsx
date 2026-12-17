import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { TeamPage } from './TeamPage'
import type { TeamList, TeamMember } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ team: vi.fn(), addMember: vi.fn(), updateMember: vi.fn(), resetPassword: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: api }
})

const base = { last_login: null, created_at: '2026-12-01T00:00:00Z', is_owner: false, must_change_password: false, is_active: true }
const BOSS: TeamMember = { ...base, id: 'owner-1', username: 'boss', email: 'boss@k.in', first_name: 'Asha', last_name: 'Owner', role: 'owner', role_label: 'Owner', is_owner: true }
const RIYA: TeamMember = { ...base, id: 'm1', username: 'riya', email: 'riya@k.in', first_name: 'Riya', last_name: 'Shah', role: 'sales', role_label: 'Sales and marketing', last_login: '2026-12-10T10:00:00Z' }
const SAM: TeamMember = { ...base, id: 'm2', username: 'sam', email: 'sam@k.in', first_name: 'Sam', last_name: '', role: 'support', role_label: 'Support', is_active: false }
const LIST: TeamList = {
  results: [BOSS, RIYA, SAM],
  assignable_roles: [{ key: 'sales', label: 'Sales' }, { key: 'accounts', label: 'Accounts' }, { key: 'support', label: 'Support' }, { key: 'analyst', label: 'Analyst' }],
}
const rows = () => screen.getAllByTestId('team-member')

describe('TeamPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.team.mockResolvedValue(LIST)
  })

  it('lists the owner and the team with role, status and last sign-in', async () => {
    renderWithClient(<TeamPage />)
    await screen.findAllByTestId('team-member')
    expect(rows()).toHaveLength(3)
    expect(within(rows()[0]).getByText('Owner account')).toBeTruthy()
    expect(within(rows()[0]).queryByRole('button')).toBeNull()                        // the owner has no actions here
    expect(within(rows()[1]).getByText('Active')).toBeTruthy()
    expect(within(rows()[2]).getByText('Deactivated')).toBeTruthy()
    expect(within(rows()[2]).getByText(/Never/)).toBeTruthy()
    expect((within(rows()[1]).getByLabelText('Role of Riya Shah') as HTMLSelectElement).value).toBe('sales')
  })

  it('shows a plain error when the team cannot be loaded', async () => {
    api.team.mockRejectedValue(new Error('boom'))
    renderWithClient(<TeamPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the team/)
  })

  it('adds a member and shows the temporary password once', async () => {
    api.addMember.mockResolvedValue({ ...RIYA, id: 'm9', username: 'new.person', first_name: 'New', last_name: 'Person', temporary_password: 'Abcd1234Efgh5678' })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await user.click(await screen.findByRole('button', { name: 'Add a team member' }))
    await user.type(screen.getByLabelText('First name'), 'New')
    await user.type(screen.getByLabelText('Last name'), 'Person')
    await user.type(screen.getByLabelText('Username'), ' new.person ')
    await user.type(screen.getByLabelText('Email'), 'new@k.in')
    await user.selectOptions(screen.getByLabelText('Role'), 'accounts')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await waitFor(() => expect(api.addMember).toHaveBeenCalledWith({
      username: 'new.person', email: 'new@k.in', first_name: 'New', last_name: 'Person', role: 'accounts',
    }))
    expect((await screen.findByTestId('temporary-password')).textContent).toBe('Abcd1234Efgh5678')
    expect(screen.getByText('Account created for New Person')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add a team member' })).toBeNull()      // finish noting the password first
    await user.click(screen.getByRole('button', { name: 'I have noted it' }))
    expect(screen.queryByTestId('temporary-password')).toBeNull()
    expect(screen.queryByText('Abcd1234Efgh5678')).toBeNull()
  })

  it('copies the password', async () => {
    api.addMember.mockResolvedValue({ ...RIYA, temporary_password: 'Secret12345Secret' })
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await user.click(await screen.findByRole('button', { name: 'Add a team member' }))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await user.click(await screen.findByRole('button', { name: 'Copy password' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Password copied.'))
  })

  it('shows the server reason when the account cannot be created', async () => {
    api.addMember.mockRejectedValue(apiError(400, { email: ['A user with this email already exists.'] }))
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await user.click(await screen.findByRole('button', { name: 'Add a team member' }))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect((await screen.findByRole('alert')).textContent).toBe('A user with this email already exists.')
    expect(screen.queryByTestId('temporary-password')).toBeNull()
  })

  it('changes a role straight away', async () => {
    api.updateMember.mockResolvedValue({ ...RIYA, role: 'accounts' })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await screen.findAllByTestId('team-member')
    await user.selectOptions(within(rows()[1]).getByLabelText('Role of Riya Shah'), 'accounts')
    await waitFor(() => expect(api.updateMember).toHaveBeenCalledWith('m1', { role: 'accounts' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Saved.'))
  })

  it('asks before deactivating, and does nothing on cancel', async () => {
    api.updateMember.mockResolvedValue({ ...RIYA, is_active: false })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await screen.findAllByTestId('team-member')
    await user.click(within(rows()[1]).getByRole('button', { name: 'Deactivate' }))
    expect(await screen.findByText('Deactivate Riya Shah?')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(api.updateMember).not.toHaveBeenCalled()
    await user.click(within(rows()[1]).getByRole('button', { name: 'Deactivate' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }))
    await waitFor(() => expect(api.updateMember).toHaveBeenCalledWith('m1', { is_active: false }))
  })

  it('reactivates without a question', async () => {
    api.updateMember.mockResolvedValue({ ...SAM, is_active: true })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await screen.findAllByTestId('team-member')
    await user.click(within(rows()[2]).getByRole('button', { name: 'Reactivate' }))
    await waitFor(() => expect(api.updateMember).toHaveBeenCalledWith('m2', { is_active: true }))
  })

  it('resets a password after confirming and shows the new temporary one', async () => {
    api.resetPassword.mockResolvedValue({ ...RIYA, temporary_password: 'NewTemp1234NewTemp' })
    const user = userEvent.setup()
    renderWithClient(<TeamPage />)
    await screen.findAllByTestId('team-member')
    await user.click(within(rows()[1]).getByRole('button', { name: 'Reset password' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Reset password' }))
    expect((await screen.findByTestId('temporary-password')).textContent).toBe('NewTemp1234NewTemp')
    expect(api.resetPassword).toHaveBeenCalledWith('m1')
  })
})
