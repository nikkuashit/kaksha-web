import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { SettingsPage } from './SettingsPage'
import type { SignupVerificationState } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ settings: vi.fn(), setSignupVerification: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: api }
})

const NOT_READY: SignupVerificationState = {
  enabled: false, source: 'environment', sms_text_confirmed: false, can_enable: false, updated_by: '',
  sms_text: '{code} is your Kaksha verification code.',
  checks: [
    { key: 'email', label: 'Email can be sent', ok: true, detail: '' },
    { key: 'sms', label: 'SMS goes to real phones', ok: false, detail: 'Test mode is on.' },
  ],
}
const READY: SignupVerificationState = { ...NOT_READY, can_enable: true, checks: NOT_READY.checks.map((c) => ({ ...c, ok: true, detail: '' })) }

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.settings.mockResolvedValue({ signup_verification: NOT_READY })
  })

  it('shows the state, each check with its reason, and the exact SMS text', async () => {
    renderWithClient(<SettingsPage />)
    expect((await screen.findByTestId('signup-state')).textContent).toMatch(/Off: new schools sign up without codes/)
    expect(screen.getByTestId('check-email').textContent).toMatch(/Ready/)
    expect(screen.getByTestId('check-sms').textContent).toMatch(/Not ready.*Test mode is on/)
    expect(screen.getByTestId('sms-text').textContent).toBe('{code} is your Kaksha verification code.')
    expect(screen.getByText(/follows the server setting/)).toBeTruthy()
  })

  it('keeps the switch off while something is not ready', async () => {
    renderWithClient(<SettingsPage />)
    expect(((await screen.findByRole('button', { name: 'Switch on' })) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(/Fix the items marked Not ready first/)).toBeTruthy()
  })

  it('switches on with the DLT confirmation and shows the new state', async () => {
    api.settings.mockResolvedValue({ signup_verification: READY })
    api.setSignupVerification.mockResolvedValue({ signup_verification: { ...READY, enabled: true, source: 'switch', sms_text_confirmed: true } })
    const user = userEvent.setup()
    renderWithClient(<SettingsPage />)
    await user.click(await screen.findByRole('checkbox', { name: /approved on the DLT portal/ }))
    await user.click(screen.getByRole('button', { name: 'Switch on' }))
    await waitFor(() => expect(api.setSignupVerification).toHaveBeenCalledWith(true, true))
    expect((await screen.findByTestId('signup-state')).textContent).toMatch(/On: new schools must verify/)
    expect(toast.success).toHaveBeenCalledWith('Saved.')
    expect(screen.getByRole('button', { name: 'Switch off' })).toBeTruthy()
  })

  it('shows the server reason when it refuses, for example the confirmation is missing', async () => {
    api.settings.mockResolvedValue({ signup_verification: READY })
    api.setSignupVerification.mockRejectedValue(apiError(400, { detail: 'Confirm that the SMS text is approved on the DLT portal first.' }))
    const user = userEvent.setup()
    renderWithClient(<SettingsPage />)
    await user.click(await screen.findByRole('button', { name: 'Switch on' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/Confirm that the SMS text is approved/)
  })

  it('switches off without any confirmation', async () => {
    api.settings.mockResolvedValue({ signup_verification: { ...READY, enabled: true, source: 'switch', sms_text_confirmed: true } })
    api.setSignupVerification.mockResolvedValue({ signup_verification: { ...READY, enabled: false, source: 'switch' } })
    const user = userEvent.setup()
    renderWithClient(<SettingsPage />)
    await user.click(await screen.findByRole('button', { name: 'Switch off' }))
    await waitFor(() => expect(api.setSignupVerification).toHaveBeenCalledWith(false, false))
    expect((await screen.findByTestId('signup-state')).textContent).toMatch(/Off:/)
  })

  it('says so when the settings cannot be loaded', async () => {
    api.settings.mockRejectedValue(new Error('boom'))
    renderWithClient(<SettingsPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the settings/)
  })
})
