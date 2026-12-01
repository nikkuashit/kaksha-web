import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FeeRemindersPanel } from './FeeRemindersPanel'
import { parseDays, stageLabel } from './feeReminderUtils'
import { feesService } from '../../../services/api/feesApi'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../../services/api/feesApi', () => ({
  feesService: {
    getReminderSettings: vi.fn(),
    updateReminderSettings: vi.fn(),
    sendReminders: vi.fn(),
    getReminderLog: vi.fn(),
  },
}))

const svc = vi.mocked(feesService)
/* eslint-disable @typescript-eslint/unbound-method */
const SETTINGS = {
  enabled: false, days_before_due: [3, 0], overdue_every_days: 7,
  max_overdue_reminders: 4, send_sms: false, send_email: false,
}

function renderPanel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><FeeRemindersPanel /></QueryClientProvider>)
}

describe('helpers', () => {
  it('parses and validates day lists', () => {
    expect(parseDays('0, 3, 3')).toEqual([3, 0])
    expect(parseDays('x')).toBeNull()
    expect(parseDays('31')).toBeNull()
  })
  it('labels stages', () => {
    expect(stageLabel('before_3')).toBe('3 days before due')
    expect(stageLabel('due_today')).toBe('Due today')
    expect(stageLabel('overdue_14')).toBe('14 days overdue')
  })
})

describe('FeeRemindersPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    svc.getReminderSettings.mockResolvedValue(SETTINGS)
    svc.getReminderLog.mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
  })

  it('shows the off-by-default note and an empty log', async () => {
    renderPanel()
    expect(await screen.findByText(/not messaged until you turn this on/i)).toBeTruthy()
    expect(await screen.findByText('No reminders sent yet')).toBeTruthy()
  })

  it('warns that SMS and email are only recorded, and saves changes', async () => {
    svc.updateReminderSettings.mockResolvedValue({ ...SETTINGS, enabled: true, send_sms: true })
    renderPanel()
    const user = userEvent.setup()
    await user.click(await screen.findByLabelText('Send fee reminders to parents'))
    await user.click(screen.getByLabelText('SMS'))
    expect(screen.getByRole('note').textContent).toMatch(/only recorded/i)
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(svc.updateReminderSettings).toHaveBeenCalled())
    expect(svc.updateReminderSettings.mock.calls[0][0]).toMatchObject({
      enabled: true, send_sms: true, days_before_due: [3, 0],
    })
  })

  it('blocks saving an invalid days list', async () => {
    renderPanel()
    const user = userEvent.setup()
    const days = await screen.findByLabelText('Days before due date')
    await user.clear(days)
    await user.type(days, 'abc')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save settings' }).disabled).toBe(true)
    expect(screen.getByText(/whole numbers 0 to 30/i)).toBeTruthy()
  })

  it('previews the count before sending and then sends', async () => {
    svc.getReminderSettings.mockResolvedValue({ ...SETTINGS, enabled: true })
    svc.sendReminders.mockImplementation((o) => Promise.resolve({
      enabled: true, dry_run: Boolean(o?.dryRun), qualifying: 5, sent: o?.dryRun ? 0 : 5, skipped: 1, failed: 0,
    }))
    renderPanel()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /send reminders now/i }))
    expect(await screen.findByText(/5 fees need a reminder today/i)).toBeTruthy()
    expect(svc.sendReminders).toHaveBeenCalledWith({ dryRun: true })
    await user.click(screen.getByRole('button', { name: 'Send reminders' }))
    expect(await screen.findByText(/Last run: 5 sent, 1 skipped, 0 failed/)).toBeTruthy()
  })

  it('shows an error state when settings fail to load', async () => {
    svc.getReminderSettings.mockRejectedValue(new Error('x'))
    renderPanel()
    expect(await screen.findByText('Could not load reminder settings')).toBeTruthy()
  })

  it('renders log rows', async () => {
    svc.getReminderLog.mockResolvedValue({
      count: 1, next: null, previous: null,
      results: [{ id: '1', student_fee: 'f', student_name: 'Kid Test', fee_name: 'Tuition',
        stage: 'before_3', channel: 'in_app', sent_at: '2026-06-12T10:00:00Z', success: true, error: '', recipients: 1 }],
    })
    renderPanel()
    expect(await screen.findByText('Kid Test')).toBeTruthy()
    expect(screen.getByText('3 days before due')).toBeTruthy()
  })
})
