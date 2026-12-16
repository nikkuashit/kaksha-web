import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { ThemeColorSection } from './ThemeColorSection'
import { SchoolIdentityCard } from './SchoolIdentityCard'
import type { SchoolIdentity } from '../../services/api/identityApi'
import { apiError, renderWithClient } from './identityTestUtils'
import { SCHOOL_THEME_VARS } from '../../lib/schoolTheme'

let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const refreshBranding = vi.hoisted(() => vi.fn())
vi.mock('../../lib/branding', () => ({
  useBranding: () => ({ schoolName: 'Sunrise Public School', logoUrl: null, themeColor: null }),
  useRefreshBranding: () => refreshBranding,
}))
const api = vi.hoisted(() => ({ getIdentity: vi.fn(), saveThemeColor: vi.fn() }))
vi.mock('../../services/api/identityApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/identityApi')>()
  return { ...actual, identityApi: { ...actual.identityApi, ...api } }
})

const identity = (theme_color: string | null): SchoolIdentity => ({
  logo_url: null,
  cover_url: null,
  logo_updated_at: null,
  cover_updated_at: null,
  theme_color,
  theme_foreground: theme_color ? '#ffffff' : null,
  theme_contrast: theme_color ? 7 : null,
})

const hexInput = () => screen.getByLabelText('Colour code') as HTMLInputElement
const picker = () => screen.getByLabelText('Pick a colour') as HTMLInputElement
const swatch = (name: RegExp) => screen.getByRole('button', { name })
const rootVar = (name: string) => document.documentElement.style.getPropertyValue(name)

function renderSection(saved: string | null = null) {
  return renderWithClient(<ThemeColorSection savedColor={saved} canEdit={!mockReadOnly} logoUrl={null} />)
}

describe('ThemeColorSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    document.documentElement.removeAttribute('style')
    refreshBranding.mockResolvedValue(undefined)
  })

  it('explains where the colour is used and offers 10 to 12 named swatches', () => {
    renderSection()
    expect(screen.getByRole('heading', { name: 'Theme colour' })).toBeTruthy()
    expect(screen.getByText(/buttons and highlights in the app, on the login page, and on certificates, ID cards, report cards and receipts/)).toBeTruthy()
    const swatches = within(screen.getByRole('group', { name: 'Preset colours' })).getAllByRole('button')
    expect(swatches.length).toBeGreaterThanOrEqual(10)
    expect(swatches.length).toBeLessThanOrEqual(12)
    swatches.forEach((b) => expect(b.getAttribute('aria-label')).toMatch(/^[A-Za-z ]+ \(#[0-9A-F]{6}\)$/))
    expect(screen.getByText(/Using the default Kaksha colour/)).toBeTruthy()
  })

  it('no Save / Cancel until something changes; the default colour is shown in the code box', () => {
    renderSection()
    expect(hexInput().value).toBe('#1e3a8a')
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Reset to default' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('choosing a swatch marks it selected, syncs the picker and the code, and updates the live previews', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(swatch(/^Green \(#15803D\)/))
    expect(swatch(/^Green/).getAttribute('aria-pressed')).toBe('true')
    expect(swatch(/^Navy/).getAttribute('aria-pressed')).toBe('false')
    expect(within(swatch(/^Green/)).queryByRole('img', { hidden: true }) ?? swatch(/^Green/).querySelector('svg')).toBeTruthy()
    expect(hexInput().value).toBe('#15803d')
    expect(picker().value).toBe('#15803d')
    const header = screen.getByTestId('theme-preview-idcard-header')
    expect(header.style.backgroundColor).toBe('rgb(21, 128, 61)')
    expect(header.style.color).toBe('rgb(255, 255, 255)')
    expect(screen.getByTestId('theme-preview-button').style.backgroundColor).toBe('rgb(21, 128, 61)')
    expect(screen.getByTestId('theme-preview-sidebar-active').style.backgroundColor).toBe('rgb(21, 128, 61)')
    expect(screen.getByTestId('theme-preview-certificate').style.border).toContain('rgb(21, 128, 61)')
    expect(screen.getByTestId('theme-preview-seal').querySelector('circle')!.getAttribute('fill')).toBe('#15803d')
    expect(screen.getByText(/not saved until you press Save/)).toBeTruthy()
  })

  it('uses dark text on the preview for a light colour', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.clear(hexInput())
    await user.type(hexInput(), '#facc15')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByTestId('theme-preview-button').style.color).toBe('rgb(15, 23, 42)')
  })

  it('typing a hex code selects the matching swatch and moves the picker', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.clear(hexInput())
    await user.type(hexInput(), '1D4ED8')
    expect(swatch(/^Blue \(#1D4ED8\)/).getAttribute('aria-pressed')).toBe('true')
    expect(picker().value).toBe('#1d4ed8')
  })

  it('the native picker updates the code and the swatches', () => {
    renderSection()
    fireEvent.change(picker(), { target: { value: '#b91c1c' } })
    expect(hexInput().value).toBe('#b91c1c')
    expect(swatch(/^Red/).getAttribute('aria-pressed')).toBe('true')
  })

  it('rejects a colour that is too light, with the friendly message, and cannot be saved', async () => {
    const user = userEvent.setup()
    renderSection('#1d4ed8')
    await user.click(swatch(/^Teal/))
    await user.clear(hexInput())
    await user.type(hexInput(), '#fafafa')
    expect((await screen.findByRole('alert')).textContent).toBe('This colour is too light for text on it. Pick a darker colour.')
    expect(hexInput().getAttribute('aria-invalid')).toBe('true')
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    expect(api.saveThemeColor).not.toHaveBeenCalled()
    // the preview keeps the last good colour
    expect(screen.getByTestId('theme-preview-button').style.backgroundColor).toBe('rgb(15, 118, 110)')
  })

  it('rejects a colour that is too dark and a malformed code', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.clear(hexInput())
    await user.type(hexInput(), '#000000')
    expect((await screen.findByRole('alert')).textContent).toMatch(/too dark/)
    await user.clear(hexInput())
    await user.type(hexInput(), '#12zz45')
    expect((await screen.findByRole('alert')).textContent).toMatch(/six digits/)
  })

  it('does not nag while a code is half typed, but does on blur', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.clear(hexInput())
    await user.type(hexInput(), '#1d4')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.tab()
    expect((await screen.findByRole('alert')).textContent).toMatch(/six digits/)
  })

  it('saves with a PATCH of the colour, toasts, applies it to the page and refreshes the branding', async () => {
    api.saveThemeColor.mockResolvedValue(identity('#1d4ed8'))
    const user = userEvent.setup()
    renderSection()
    await user.click(swatch(/^Blue/))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.saveThemeColor).toHaveBeenCalledWith('#1d4ed8'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Theme colour saved.'))
    expect(rootVar('--school-primary')).toBe('#1d4ed8')
    expect(rootVar('--school-primary-foreground')).toBe('#ffffff')
    expect(refreshBranding).toHaveBeenCalled()
    // saved: no more Save / Cancel
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).toBeNull())
    expect(screen.queryByText(/not saved until/)).toBeNull()
  })

  it('shows the server message for a 400 {theme_color: [msg]} and keeps the draft', async () => {
    api.saveThemeColor.mockRejectedValue(apiError(400, { theme_color: ['This colour is too light for text on it. Pick a darker colour.'] }))
    const user = userEvent.setup()
    renderSection()
    await user.click(swatch(/^Amber/))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('alert')).textContent).toBe('This colour is too light for text on it. Pick a darker colour.')
    expect(toast.success).not.toHaveBeenCalled()
    expect(rootVar('--school-primary')).toBe('')
    expect(hexInput().value).toBe('#b45309')
  })

  it('shows a {detail} message, and a generic one when the body has none', async () => {
    api.saveThemeColor.mockRejectedValueOnce(apiError(400, { detail: 'Unusable colour.' }))
    const user = userEvent.setup()
    renderSection()
    await user.click(swatch(/^Red/))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Unusable colour.')
    api.saveThemeColor.mockRejectedValueOnce(new Error('network'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('The theme colour could not be saved. Please try again.'))
  })

  it('Cancel puts back the saved colour', async () => {
    const user = userEvent.setup()
    renderSection('#1d4ed8')
    expect(hexInput().value).toBe('#1d4ed8')
    expect(swatch(/^Blue/).getAttribute('aria-pressed')).toBe('true')
    await user.click(swatch(/^Teal/))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(hexInput().value).toBe('#1d4ed8')
    expect(swatch(/^Blue/).getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('Reset to default drafts the default; saving it sends null and clears the page theme', async () => {
    api.saveThemeColor.mockResolvedValue(identity(null))
    document.documentElement.style.setProperty('--school-primary', '#1d4ed8')
    const user = userEvent.setup()
    renderSection('#1d4ed8')
    await user.click(screen.getByRole('button', { name: 'Reset to default' }))
    expect(hexInput().value).toBe('#1e3a8a')
    expect(screen.getByText(/Using the default Kaksha colour/)).toBeTruthy()
    expect(screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.saveThemeColor).toHaveBeenCalledWith(null))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Theme colour reset to the default.'))
    SCHOOL_THEME_VARS.forEach((name) => expect(rootVar(name), name).toBe(''))
  })

  it('is read-only: previews and the colour show, but nothing can be changed', () => {
    mockReadOnly = true
    renderSection('#1d4ed8')
    expect(hexInput().disabled).toBe(true)
    expect(picker().disabled).toBe(true)
    within(screen.getByRole('group', { name: 'Preset colours' }))
      .getAllByRole('button')
      .forEach((b) => expect((b as HTMLButtonElement).disabled).toBe(true))
    expect(screen.queryByRole('button', { name: 'Reset to default' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    expect(screen.getByTestId('theme-preview-button').style.backgroundColor).toBe('rgb(29, 78, 216)')
  })

  it('the preview shows the school name', () => {
    renderSection()
    expect(within(screen.getByTestId('theme-preview-idcard')).getByText('Sunrise Public School')).toBeTruthy()
    expect(within(screen.getByTestId('theme-preview-certificate')).getByText('Certificate')).toBeTruthy()
  })
})

describe('SchoolIdentityCard theme block', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
  })

  it('shows the saved theme colour from the identity', async () => {
    api.getIdentity.mockResolvedValue(identity('#0f766e'))
    renderWithClient(<SchoolIdentityCard />)
    expect(await screen.findByRole('heading', { name: 'Theme colour' })).toBeTruthy()
    expect(hexInput().value).toBe('#0f766e')
  })

  it('works with an identity that has no theme fields (older API)', async () => {
    api.getIdentity.mockResolvedValue({ logo_url: null, cover_url: null, logo_updated_at: null, cover_updated_at: null })
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'Theme colour' })
    expect(hexInput().value).toBe('#1e3a8a')
  })
})
