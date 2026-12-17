import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { HubOverviewTab } from './HubOverviewTab'
import { apiError, renderWithClient } from '../identity/identityTestUtils'
import { HEALTH, SETTINGS, USAGE } from './hubTestData'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({
  getSettings: vi.fn(), patchSettings: vi.fn(), getUsage: vi.fn(), getHealth: vi.fn(), testSend: vi.fn(),
}))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})
const quote = vi.hoisted(() => ({ getMyQuote: vi.fn() }))
vi.mock('../../services/api/pricingApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/pricingApi')>()
  return { ...actual, pricingService: { ...actual.pricingService, ...quote } }
})

const QUOTE = {
  usage: {
    whatsapp: { used: 31, included: 1000, overage_units: 0, overage_amount: 0, unlimited: false },
    sms: { used: 5, included: null, overage_units: 0, overage_amount: 0, unlimited: true },
    voice: { used: 0, included: 50, overage_units: 0, overage_amount: 0, unlimited: false },
  },
}

describe('HubOverviewTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getSettings.mockResolvedValue(SETTINGS)
    api.getHealth.mockResolvedValue(HEALTH)
    api.getUsage.mockResolvedValue(USAGE)
    quote.getMyQuote.mockResolvedValue(QUOTE)
  })

  it('shows the master switch off with an explanation, and the test-mode badge and warning', async () => {
    renderWithClient(<HubOverviewTab canEdit />)
    const sw = await screen.findByRole('switch', { name: /Send alerts and reminders to parents/ })
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByTestId('hub-master-state').textContent).toMatch(/Off/)
    expect(screen.getByText(/While this is off nothing new is sent/)).toBeTruthy()
    expect(screen.getByTestId('hub-mode-badge').textContent).toBe('Test mode')
    expect(screen.getByTestId('hub-test-warning').textContent).toMatch(/messages go to test numbers only/)
  })

  it('shows Live and no warning for a real provider, unless the health check says test mode', async () => {
    api.getSettings.mockResolvedValue({ ...SETTINGS, provider: 'aggregator' })
    renderWithClient(<HubOverviewTab canEdit />)
    expect((await screen.findByTestId('hub-mode-badge')).textContent).toBe('Live')
    expect(screen.queryByTestId('hub-test-warning')).toBeNull()
  })

  it('health says test mode even for a real provider name', async () => {
    api.getSettings.mockResolvedValue({ ...SETTINGS, provider: 'aggregator' })
    api.getHealth.mockResolvedValue({ ...HEALTH, testMode: true })
    renderWithClient(<HubOverviewTab canEdit />)
    await waitFor(() => expect(screen.getByTestId('hub-mode-badge').textContent).toBe('Test mode'))
  })

  it('asks for confirmation before turning on, and saves only after Turn on', async () => {
    api.patchSettings.mockResolvedValue({ ...SETTINGS, enabled: true })
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-master-switch'))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/Parents will start receiving WhatsApp, SMS and call alerts/)).toBeTruthy()
    expect(api.patchSettings).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Turn on' }))
    await waitFor(() => expect(api.patchSettings).toHaveBeenCalledWith({ enabled: true }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Alerts and reminders are on.'))
  })

  it('does nothing when the confirmation is cancelled', async () => {
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-master-switch'))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(api.patchSettings).not.toHaveBeenCalled()
  })

  it('turning off has its own warning', async () => {
    api.getSettings.mockResolvedValue({ ...SETTINGS, enabled: true })
    api.patchSettings.mockResolvedValue({ ...SETTINGS, enabled: false })
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-master-switch'))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/WhatsApp, SMS and calls will stop/)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Turn off' }))
    await waitFor(() => expect(api.patchSettings).toHaveBeenCalledWith({ enabled: false }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Alerts and reminders are off.'))
  })

  it('shows a server error from the switch', async () => {
    api.patchSettings.mockRejectedValue(apiError(403, { detail: 'Only school administrators can do this.' }))
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-master-switch'))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Turn on' }))
    expect((await screen.findByTestId('error-list')).textContent).toMatch(/Only school administrators/)
  })

  it('a viewer cannot flip the switch or send a test', async () => {
    renderWithClient(<HubOverviewTab canEdit={false} />)
    expect((await screen.findByTestId('hub-master-switch') as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByTestId('hub-test-send') as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('You can look at these settings but not change them.')).toBeTruthy()
  })

  it('shows the health card', async () => {
    renderWithClient(<HubOverviewTab canEdit />)
    expect((await screen.findByTestId('health-templates')).textContent).toBe('8 of 11 approved (2 waiting, 1 rejected)')
    expect(screen.getByTestId('health-queue').textContent).toBe('3 messages')
    expect(screen.getByTestId('health-failures').textContent).toBe('0 messages')
    expect(screen.getByTestId('health-last-run').textContent).not.toBe('-')
  })

  it('health card copes with missing fields and with a failing endpoint', async () => {
    api.getHealth.mockResolvedValue({ provider: null, testMode: null, templates: null, lastWorkerRun: null, queueDepth: null, failures: null })
    const { unmount } = renderWithClient(<HubOverviewTab canEdit />)
    expect((await screen.findByTestId('health-last-run')).textContent).toBe('Has not run yet')
    expect(screen.getByTestId('health-templates').textContent).toBe('Not available')
    unmount()
    api.getHealth.mockRejectedValue(apiError(404, {}))
    renderWithClient(<HubOverviewTab canEdit />)
    expect((await screen.findByText('Could not load the health check.')).closest('[role="alert"]')).toBeTruthy()
  })

  it('shows usage bars against daily caps and the plan allowance, and the cost against the cap', async () => {
    renderWithClient(<HubOverviewTab canEdit />)
    const today = await screen.findByTestId('usage-today-whatsapp')
    expect(today.textContent).toContain('450 of 500 today')
    expect(within(today).getByRole('progressbar').getAttribute('aria-valuenow')).toBe('90')
    expect(screen.getByTestId('usage-today-sms').textContent).toContain('4 of 300 today')
    expect(screen.getByTestId('usage-today-voice').textContent).toContain('0 today, no limit set')
    await waitFor(() => expect(screen.getByTestId('usage-month-whatsapp').textContent).toContain('31 of 1000 included'))
    expect(screen.getByTestId('usage-month-sms').textContent).toContain('5 this month')
    expect(screen.getByTestId('usage-month-voice').textContent).toContain('0 of 50 included')
    expect(screen.getByTestId('usage-cost').textContent).toContain('₹12.40 of ₹1,500 monthly limit')
  })

  it('still shows the caps when the plan allowance cannot be read', async () => {
    quote.getMyQuote.mockRejectedValue(apiError(500, {}))
    renderWithClient(<HubOverviewTab canEdit />)
    expect((await screen.findByTestId('usage-today-whatsapp')).textContent).toContain('450 of 500')
    expect(screen.getByTestId('usage-month-whatsapp').textContent).toContain('31 this month')
  })

  it('sends a test to the admin and shows the masked destination', async () => {
    api.testSend.mockResolvedValue({ ok: true, masked_to: '******1234' })
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.selectOptions(await screen.findByLabelText('Send a test by'), 'sms')
    await user.click(screen.getByTestId('hub-test-send'))
    await waitFor(() => expect(api.testSend).toHaveBeenCalledWith('sms'))
    expect((await screen.findByText('Test sent to ******1234.')).getAttribute('role')).toBe('status')
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Test sent to ******1234.'))
  })

  it('explains a test failure: no phone in the profile, or a provider error', async () => {
    api.testSend.mockRejectedValueOnce(apiError(400, { detail: 'Add your phone number to your profile first.' }))
    renderWithClient(<HubOverviewTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('hub-test-send'))
    expect((await screen.findByRole('alert')).textContent).toBe('Add your phone number to your profile first.')
    api.testSend.mockRejectedValueOnce(apiError(502, { ok: false, error: 'provider_error' }))
    await user.click(screen.getByTestId('hub-test-send'))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('The test could not be sent (reason: provider_error).'))
  })
})
