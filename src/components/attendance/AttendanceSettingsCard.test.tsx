/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { AttendanceSettingsCard } from './AttendanceSettingsCard'

vi.mock('../../services/api/attendanceModesApi', () => ({
  attendanceModesApi: { getSettings: vi.fn(), updateSettings: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

const api = vi.mocked(attendanceModesApi)
const base = {
  mode: 'daily' as const, daily_present_threshold_percent: 75, allow_backdated_entry: false,
  max_backdated_days: 3, notify_parents_on_absent: true, low_attendance_threshold: 75, mode_changed_at: null,
}

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><AttendanceSettingsCard /></QueryClientProvider>)
}

describe('AttendanceSettingsCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('shows a loading state, then the current mode', async () => {
    api.getSettings.mockResolvedValue(base)
    renderCard()
    expect(screen.getByRole('status')).toBeTruthy()
    const daily = (await screen.findByRole('radio', { name: /once a day/i })) as HTMLInputElement
    expect(daily.checked).toBe(true)
    expect(screen.queryByText(/counts as present for the day/)).toBeNull()
  })

  it('shows an error with retry', async () => {
    api.getSettings.mockRejectedValue(new Error('x'))
    renderCard()
    expect(await screen.findByRole('alert')).toBeTruthy()
  })

  it('asks for confirmation, patches the mode, and shows the API warning', async () => {
    api.getSettings.mockResolvedValue(base)
    api.updateSettings.mockResolvedValue({ ...base, mode: 'period', warning: 'Today already has daily marks.' })
    const user = userEvent.setup()
    renderCard()
    await user.click(await screen.findByRole('radio', { name: /every period/i }))
    expect(api.updateSettings).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', { name: /switch mode/i }))
    await waitFor(() => expect(api.updateSettings).toHaveBeenCalledWith({ mode: 'period' }))
    expect(await screen.findByText('Today already has daily marks.')).toBeTruthy()
    expect(vi.mocked(toast.success)).toHaveBeenCalled()
  })

  it('does nothing when the confirmation is cancelled', async () => {
    api.getSettings.mockResolvedValue(base)
    const user = userEvent.setup()
    renderCard()
    await user.click(await screen.findByRole('radio', { name: /every period/i }))
    await user.click(await screen.findByRole('button', { name: /cancel/i }))
    expect(api.updateSettings).not.toHaveBeenCalled()
  })

  it('toasts an error when switching fails', async () => {
    api.getSettings.mockResolvedValue(base)
    api.updateSettings.mockRejectedValue(new Error('no'))
    const user = userEvent.setup()
    renderCard()
    await user.click(await screen.findByRole('radio', { name: /every period/i }))
    await user.click(await screen.findByRole('button', { name: /switch mode/i }))
    await waitFor(() => expect(vi.mocked(toast.error)).toHaveBeenCalled())
  })

  it('shows the threshold sentence only in period mode and saves other fields without mode', async () => {
    api.getSettings.mockResolvedValue({ ...base, mode: 'period' })
    api.updateSettings.mockResolvedValue({ ...base, mode: 'period', allow_backdated_entry: true })
    const user = userEvent.setup()
    renderCard()
    expect(await screen.findByText(/counts as present for the day when present in at least 75% of the periods marked/)).toBeTruthy()
    await user.click(screen.getByLabelText(/past days/i))
    await user.click(screen.getByRole('button', { name: /save settings/i }))
    await waitFor(() => expect(api.updateSettings).toHaveBeenCalled())
    const body = api.updateSettings.mock.calls[0][0]
    expect(body.allow_backdated_entry).toBe(true)
    expect('mode' in body).toBe(false)
  })
})
