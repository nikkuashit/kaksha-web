import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { HubHoursTab } from './HubHoursTab'
import { apiError, renderWithClient } from '../identity/identityTestUtils'
import { SETTINGS } from './hubTestData'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ getSettings: vi.fn(), patchSettings: vi.fn() }))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})

const save = () => screen.getByTestId('hub-hours-save') as HTMLButtonElement

describe('HubHoursTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getSettings.mockResolvedValue(SETTINGS)
    api.patchSettings.mockImplementation((body: object) => Promise.resolve({ ...SETTINGS, ...body }))
  })

  it('shows the school hours, the Asia/Kolkata default and the voice-calls explanation', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    expect(((await screen.findByLabelText('School opens')) as HTMLInputElement).value).toBe('08:00')
    expect((screen.getByLabelText('School closes') as HTMLInputElement).value).toBe('15:00')
    expect((screen.getByLabelText('Time zone') as HTMLInputElement).value).toBe('Asia/Kolkata')
    expect(screen.getByTestId('hub-voice-note').textContent).toMatch(/Voice calls are only made during school hours/)
    expect((screen.getByLabelText('Mon') as HTMLInputElement).checked).toBe(true)
    expect((screen.getByLabelText('Sun') as HTMLInputElement).checked).toBe(false)
    expect((screen.getByLabelText('WhatsApp') as HTMLInputElement).value).toBe('500')
    expect((screen.getByLabelText('Voice call') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Most spend per month (rupees)') as HTMLInputElement).value).toBe('1500')
    expect(screen.getByText('2026-12-25')).toBeTruthy()
    expect(save().disabled).toBe(true)
  })

  it('saves edited hours, days, caps and closed dates in the API shape', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await screen.findByLabelText('School opens')
    fireEvent.change(screen.getByLabelText('School opens'), { target: { value: '09:00' } })
    await user.click(screen.getByLabelText('Sun'))
    await user.click(screen.getByLabelText('Sat'))
    await user.clear(screen.getByLabelText('SMS'))
    await user.type(screen.getByLabelText('Voice call'), '40')
    fireEvent.change(screen.getByLabelText('Date to add'), { target: { value: '2026-12-31' } })
    await user.click(screen.getByRole('button', { name: 'Add date' }))
    await user.click(screen.getByRole('button', { name: 'Remove 2026-12-25' }))
    await user.selectOptions(screen.getByLabelText('Default language for messages'), 'hi')
    expect(save().disabled).toBe(false)
    await user.click(save())
    await waitFor(() => expect(api.patchSettings).toHaveBeenCalledTimes(1))
    expect(api.patchSettings.mock.calls[0][0]).toEqual({
      daily_cap_per_channel: { whatsapp: 500, voice: 40 },
      monthly_cost_cap: '1500.00',
      alert_threshold_percent: 80,
      default_language: 'hi',
      hours: {
        working_weekdays: [0, 1, 2, 3, 4, 6],
        open_time: '09:00',
        close_time: '15:00',
        timezone: 'Asia/Kolkata',
        closed_dates: ['2026-12-31'],
        message_window_start: '07:00',
        message_window_end: '21:00',
      },
    })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('School hours and rules saved.'))
  })

  it('blocks saving and says why when the times are the wrong way round', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    await screen.findByLabelText('School opens')
    fireEvent.change(screen.getByLabelText('School opens'), { target: { value: '16:00' } })
    expect((await screen.findByText('School must open before it closes.')).getAttribute('role')).toBe('alert')
    expect(save().disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('School opens'), { target: { value: '08:00' } })
    fireEvent.change(screen.getByLabelText('and stop at'), { target: { value: '06:00' } })
    expect(await screen.findByText('The message window must start before it ends.')).toBeTruthy()
    expect(save().disabled).toBe(true)
  })

  it('rejects bad caps, a negative monthly cap and a threshold out of range', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await screen.findByLabelText('School opens')
    await user.type(screen.getByLabelText('SMS'), 'x')
    expect(await screen.findByText('Limits must be whole numbers, 0 or more.')).toBeTruthy()
    expect(save().disabled).toBe(true)
    await user.clear(screen.getByLabelText('SMS'))
    await user.type(screen.getByLabelText('SMS'), '10')
    await user.clear(screen.getByLabelText('Most spend per month (rupees)'))
    await user.type(screen.getByLabelText('Most spend per month (rupees)'), '-5')
    expect(await screen.findByText('Enter an amount of 0 or more.')).toBeTruthy()
    await user.clear(screen.getByLabelText('Most spend per month (rupees)'))
    await user.clear(screen.getByLabelText('Warn me at (percent)'))
    await user.type(screen.getByLabelText('Warn me at (percent)'), '150')
    expect(await screen.findByText('Enter a number from 1 to 100.')).toBeTruthy()
    expect(save().disabled).toBe(true)
  })

  it('needs at least one working day', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await screen.findByLabelText('School opens')
    for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) {await user.click(screen.getByLabelText(d))}
    expect(await screen.findByText('Pick at least one day.')).toBeTruthy()
    expect(save().disabled).toBe(true)
  })

  it('shows the server message, for example an unknown time zone', async () => {
    api.patchSettings.mockRejectedValue(apiError(400, { hours: { timezone: ['Unknown time zone.'] } }))
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await user.clear(await screen.findByLabelText('Time zone'))
    await user.type(screen.getByLabelText('Time zone'), 'Mars/Base')
    await user.click(save())
    expect((await screen.findByTestId('error-list')).textContent).toBe('Unknown time zone.')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('"assume consent" explains itself and needs a confirmation', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    expect((await screen.findByText(/Turn this on only if your admission form already asks parents/)).textContent).toBeTruthy()
    expect(screen.getByText(/never contacted on it, even for safety alerts/)).toBeTruthy()
    const sw = screen.getByTestId('hub-consent-switch')
    expect(sw.getAttribute('aria-checked')).toBe('false')
    await user.click(sw)
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/Only do this if your admission form collected their consent/)).toBeTruthy()
    expect(api.patchSettings).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Yes, assume consent' }))
    await waitFor(() => expect(api.patchSettings).toHaveBeenCalledWith({ assume_consent_for_transactional: true }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Consent is now assumed for school messages.'))
  })

  it('cancelling the consent confirmation changes nothing', async () => {
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-consent-switch'))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(api.patchSettings).not.toHaveBeenCalled()
  })

  it('a viewer sees everything disabled and no save button', async () => {
    renderWithClient(<HubHoursTab canEdit={false} />)
    expect(((await screen.findByLabelText('School opens')) as HTMLInputElement).disabled).toBe(true)
    expect(screen.getByLabelText('Mon').matches(':disabled')).toBe(true)
    expect(screen.queryByTestId('hub-hours-save')).toBeNull()
    expect((screen.getByTestId('hub-consent-switch') as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Add date' })).toBeNull()
    expect(screen.getByText('You can look at these settings but not change them.')).toBeTruthy()
  })

  it('shows an error with a retry when the settings cannot be loaded', async () => {
    api.getSettings.mockRejectedValueOnce(apiError(500, {}))
    renderWithClient(<HubHoursTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByLabelText('School opens')).toBeTruthy()
  })
})
