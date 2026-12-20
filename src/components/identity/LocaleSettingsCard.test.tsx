import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { LocaleSettingsCard } from './LocaleSettingsCard'
import { renderWithClient, apiError } from './identityTestUtils'
import { DEFAULT_LOCALE, getLocale, setLocale } from '../../lib/locale'
import type { LocaleSettings } from '../../services/api/localeApi'

let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }))
vi.mock('../../services/api/localeApi', () => ({ localeApi: api }))

const settings: LocaleSettings = {
  ...DEFAULT_LOCALE,
  options: {
    countries: [
      { code: 'IN', country_code: 'IN', timezone: 'Asia/Kolkata', default_language: 'en', currency: 'INR', weekend_days: [6] },
      { code: 'AE', country_code: 'AE', timezone: 'Asia/Dubai', default_language: 'en', currency: 'AED', weekend_days: [5, 6] },
    ],
    currencies: ['AED', 'INR'],
    languages: ['en', 'hi'],
  },
}

beforeEach(() => {
  mockReadOnly = false
  api.get.mockReset().mockResolvedValue(settings)
  api.save.mockReset()
  vi.mocked(toast.success).mockClear()
  vi.mocked(toast.error).mockClear()
  setLocale(DEFAULT_LOCALE)
  vi.stubGlobal('location', { ...window.location, reload: vi.fn() })
})

afterEach(() => { vi.unstubAllGlobals() })

describe('LocaleSettingsCard', () => {
  it('shows the current settings', async () => {
    renderWithClient(<LocaleSettingsCard />)
    expect(await screen.findByLabelText('Currency')).toHaveValue('INR')
    expect(screen.getByLabelText('Country')).toHaveValue('IN')
    expect(screen.getByLabelText(/Time zone/)).toHaveValue('Asia/Kolkata')
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('choosing a country fills in currency, time zone and weekend', async () => {
    renderWithClient(<LocaleSettingsCard />)
    await userEvent.selectOptions(await screen.findByLabelText('Country'), 'AE')
    expect(screen.getByLabelText('Currency')).toHaveValue('AED')
    expect(screen.getByLabelText(/Time zone/)).toHaveValue('Asia/Dubai')
    expect(screen.getByRole('checkbox', { name: 'Saturday' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Friday' })).not.toBeChecked()
  })

  it('saves the chosen values and remembers them', async () => {
    api.save.mockResolvedValue({ ...DEFAULT_LOCALE, country_code: 'AE', currency: 'AED', timezone: 'Asia/Dubai', weekend_days: [5, 6] })
    renderWithClient(<LocaleSettingsCard />)
    await userEvent.selectOptions(await screen.findByLabelText('Country'), 'AE')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Friday' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.save).toHaveBeenCalledWith({
      country_code: 'AE', currency: 'AED', timezone: 'Asia/Dubai', default_language: 'en', weekend_days: [4, 5, 6],
    }))
    await waitFor(() => expect(getLocale().currency).toBe('AED'))
    expect(toast.success).toHaveBeenCalled()
  })

  it('shows the server message when the save is refused', async () => {
    api.save.mockRejectedValue(apiError(400, { timezone: ['Unknown time zone'] }))
    renderWithClient(<LocaleSettingsCard />)
    await userEvent.selectOptions(await screen.findByLabelText('Country'), 'AE')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unknown time zone'))
    expect(getLocale().currency).toBe('INR')
  })

  it('is read-only for people who cannot edit', async () => {
    mockReadOnly = true
    renderWithClient(<LocaleSettingsCard />)
    expect(await screen.findByLabelText('Currency')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('says so when the settings cannot be loaded', async () => {
    api.get.mockRejectedValue(new Error('x'))
    renderWithClient(<LocaleSettingsCard />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load')
  })
})
