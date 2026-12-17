import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { GuardianPreferences } from './GuardianPreferences'
import { channelIsOn } from '../../lib/hubPrefs'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { pk: 3, role: 'parent', phone: '+919876543210' } }) }))
const api = vi.hoisted(() => ({ getMyPreferences: vi.fn(), patchMyPreferences: vi.fn() }))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})

const PREFS = {
  language: '', preferred_channels: [], effective_language: 'en',
  consents: { in_app: 'unknown', push: 'unknown', whatsapp: 'opted_in', sms: 'unknown', voice: 'opted_out' },
  languages: { en: 'English', hi: 'हिन्दी (Hindi)' },
}

describe('channelIsOn', () => {
  it('is on unless the parent opted out', () => {
    expect(channelIsOn({ sms: 'opted_out' }, 'sms')).toBe(false)
    expect(channelIsOn({ sms: 'opted_in' }, 'sms')).toBe(true)
    expect(channelIsOn({}, 'sms')).toBe(true)
    expect(channelIsOn(undefined, 'push')).toBe(true)
  })
})

describe('GuardianPreferences', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getMyPreferences.mockResolvedValue(PREFS)
    api.patchMyPreferences.mockImplementation((body: { consents?: object; language?: string }) =>
      Promise.resolve({ ...PREFS, ...body, consents: { ...PREFS.consents, ...(body.consents ?? {}) } }))
  })

  it('shows switches for WhatsApp, SMS, calls and push with their current state', async () => {
    renderWithClient(<GuardianPreferences />)
    await screen.findByTestId('pref-switch-whatsapp')
    expect(screen.getByTestId('pref-switch-whatsapp').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('pref-switch-sms').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('pref-switch-voice').getAttribute('aria-checked')).toBe('false')
    expect(screen.getByTestId('pref-switch-push').getAttribute('aria-checked')).toBe('true')
    expect(within(screen.getByTestId('pref-sms')).getByText(/You have not chosen yet/)).toBeTruthy()
  })

  it('explains STOP, calls in school hours and the critical safety exception', async () => {
    renderWithClient(<GuardianPreferences />)
    expect((await screen.findByTestId('prefs-stop')).textContent).toMatch(/reply STOP/)
    expect(screen.getByTestId('prefs-quiet').textContent).toBe('Calls are only made during school hours.')
    expect(screen.getByTestId('prefs-critical').textContent).toMatch(/we may still call you/)
  })

  it('opting out of a channel is one tap and confirmed with a toast', async () => {
    renderWithClient(<GuardianPreferences />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('pref-switch-sms'))
    await waitFor(() => expect(api.patchMyPreferences).toHaveBeenCalledWith({ consents: { sms: 'opted_out' } }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('SMS is off. You will not get messages this way.'))
    await waitFor(() => expect(screen.getByTestId('pref-switch-sms').getAttribute('aria-checked')).toBe('false'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('turning a channel back on records opted_in', async () => {
    renderWithClient(<GuardianPreferences />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('pref-switch-voice'))
    await waitFor(() => expect(api.patchMyPreferences).toHaveBeenCalledWith({ consents: { voice: 'opted_in' } }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Phone calls is on.'))
  })

  it('saves the language', async () => {
    renderWithClient(<GuardianPreferences />)
    const user = userEvent.setup()
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Language' }), 'hi')
    await waitFor(() => expect(api.patchMyPreferences).toHaveBeenCalledWith({ language: 'hi' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Language saved.'))
  })

  it('lists the phone numbers masked and read-only', async () => {
    renderWithClient(<GuardianPreferences />)
    expect((await screen.findByTestId('prefs-phones')).textContent).toBe('******3210')
    expect(document.body.textContent).not.toContain('98765')
    expect(screen.getByText('To change a number, please contact the school office.')).toBeTruthy()
  })

  it('shows the server message when saving fails, without toasting success', async () => {
    api.patchMyPreferences.mockRejectedValue(apiError(403, { detail: 'This demo account is read-only.' }))
    renderWithClient(<GuardianPreferences />)
    await userEvent.setup().click(await screen.findByTestId('pref-switch-sms'))
    expect((await screen.findByTestId('error-list')).textContent).toBe('This demo account is read-only.')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows an error with retry when the preferences cannot load, and links back', async () => {
    api.getMyPreferences.mockRejectedValueOnce(apiError(404, { detail: 'No guardian record is linked to this login.' }))
    renderWithClient(<GuardianPreferences />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('pref-switch-sms')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Back to notifications/ }).getAttribute('href')).toBe('/parent/notifications')
  })
})
