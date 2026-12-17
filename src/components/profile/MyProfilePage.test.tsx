import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { MyProfilePage } from './MyProfilePage'
import type { MyProfile } from '../../services/api/profileApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn(), changePassword: vi.fn() }))
vi.mock('../../services/api/profileApi', () => ({ profileApi: api }))

const OWNER: MyProfile = { username: 'admin', email: 'owner@example.com', first_name: 'Ashit', last_name: '', role: 'super_admin', phone: '' }

describe('MyProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue(OWNER)
  })

  it('shows the signed-in details, with username, email and role read-only', async () => {
    renderWithClient(<MyProfilePage />)
    expect(await screen.findByLabelText('First name')).toHaveProperty('value', 'Ashit')
    for (const label of ['Username', 'Email', 'Role']) {
      expect(screen.getByLabelText(label)).toHaveProperty('disabled', true)
    }
    expect(screen.getByLabelText('Username')).toHaveProperty('value', 'admin')
    expect(screen.getByLabelText('Role')).toHaveProperty('value', 'Super Administrator')
  })

  it('saves a trimmed name and a mobile number with spaces and dashes removed', async () => {
    api.update.mockResolvedValue({ ...OWNER, phone: '9424144355' })
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    const phone = await screen.findByLabelText('Mobile number')
    await user.type(phone, '94241 44355')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    await waitFor(() => expect(api.update).toHaveBeenCalledWith({ first_name: 'Ashit', last_name: '', phone: '9424144355' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Your details were saved.'))
  })

  it('refuses a mobile number that is not a valid Indian mobile, before calling the API', async () => {
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    await user.type(await screen.findByLabelText('Mobile number'), '12345')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/valid 10-digit mobile number/)
    expect(api.update).not.toHaveBeenCalled()
  })

  it('allows leaving the number empty and refuses an empty first name', async () => {
    api.update.mockResolvedValue(OWNER)
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    const first = await screen.findByLabelText('First name')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1))
    await user.clear(first)
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/first name/)
    expect(api.update).toHaveBeenCalledTimes(1)
  })

  it('shows the server message when saving is refused', async () => {
    api.update.mockRejectedValue(apiError(400, { phone: ['Enter a valid phone number.'] }))
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    await user.type(await screen.findByLabelText('Mobile number'), '9424144355')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Enter a valid phone number.')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('checks the new password before sending: current required, 8+ characters, both match', async () => {
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    await screen.findByLabelText('First name')
    const submit = () => user.click(screen.getByRole('button', { name: 'Change password' }))
    await submit()
    expect((await screen.findByRole('alert')).textContent).toMatch(/current password/)
    await user.type(screen.getByLabelText('Current password'), 'old-password')
    await user.type(screen.getByLabelText('New password'), 'short')
    await submit()
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/at least 8/))
    await user.clear(screen.getByLabelText('New password'))
    await user.type(screen.getByLabelText('New password'), 'long-enough-1')
    await user.type(screen.getByLabelText('Repeat the new password'), 'different-1')
    await submit()
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/do not match/))
    expect(api.changePassword).not.toHaveBeenCalled()
  })

  it('changes the password and clears the boxes', async () => {
    api.changePassword.mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    await screen.findByLabelText('First name')
    await user.type(screen.getByLabelText('Current password'), 'old-password')
    await user.type(screen.getByLabelText('New password'), 'long-enough-1')
    await user.type(screen.getByLabelText('Repeat the new password'), 'long-enough-1')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    await waitFor(() => expect(api.changePassword).toHaveBeenCalledWith('old-password', 'long-enough-1'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Your password was changed.'))
    expect(screen.getByLabelText('Current password')).toHaveProperty('value', '')
  })

  it('shows the server reason when the current password is wrong', async () => {
    api.changePassword.mockRejectedValue(apiError(400, { current_password: ['Current password is incorrect.'] }))
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage />)
    await screen.findByLabelText('First name')
    await user.type(screen.getByLabelText('Current password'), 'wrong-one')
    await user.type(screen.getByLabelText('New password'), 'long-enough-1')
    await user.type(screen.getByLabelText('Repeat the new password'), 'long-enough-1')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Current password is incorrect.')
  })

  it('says so when the profile cannot be loaded', async () => {
    api.get.mockRejectedValue(new Error('boom'))
    renderWithClient(<MyProfilePage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load your profile/)
  })
})

describe('MyProfilePage for company staff (no phone)', () => {
  it('hides the mobile number and saves the name without touching it', async () => {
    api.get.mockResolvedValue({ ...OWNER, role: 'platform_staff', phone: '' })
    api.update.mockResolvedValue({ ...OWNER, first_name: 'Riya' })
    const user = userEvent.setup()
    renderWithClient(<MyProfilePage showPhone={false} />)
    const first = await screen.findByLabelText('First name')
    expect(screen.queryByLabelText('Mobile number')).toBeNull()
    expect(screen.getByLabelText('Role')).toHaveProperty('value', 'Company team')
    await user.clear(first)
    await user.type(first, 'Riya')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    await waitFor(() => expect(api.update).toHaveBeenCalledWith({ first_name: 'Riya', last_name: '', phone: '' }))
  })
})
