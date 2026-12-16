import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { SchoolIdentityCard } from './SchoolIdentityCard'
import type { SchoolIdentity } from '../../services/api/identityApi'
import { apiError, pngFile, renderWithClient } from './identityTestUtils'

let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({
  getIdentity: vi.fn(),
  saveIdentity: vi.fn(),
  removeIdentityImage: vi.fn(),
}))
vi.mock('../../services/api/identityApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/identityApi')>()
  return { ...actual, identityApi: { ...actual.identityApi, ...api } }
})

const EMPTY: SchoolIdentity = { logo_url: null, cover_url: null, logo_updated_at: null, cover_updated_at: null }
const WITH_LOGO: SchoolIdentity = { ...EMPTY, logo_url: 'https://cdn.example/logo.png', logo_updated_at: '2026-12-01T00:00:00Z' }

const MB = 1024 * 1024
const logoInput = () => screen.getByLabelText('Choose a logo file') as HTMLInputElement
const coverInput = () => screen.getByLabelText('Choose a cover picture file') as HTMLInputElement
const pick = (input: HTMLInputElement, file: File) => fireEvent.change(input, { target: { files: [file] } })

describe('SchoolIdentityCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    api.getIdentity.mockResolvedValue(EMPTY)
  })

  it('shows the logo and cover sections with where each appears, and marks the cover Optional', async () => {
    renderWithClient(<SchoolIdentityCard />)
    expect(await screen.findByRole('heading', { name: 'School logo' })).toBeTruthy()
    expect(screen.getByText(/sidebar, on the login page, and on report cards, receipts, certificates and ID cards/)).toBeTruthy()
    expect(screen.getByText(/login page and at the top of the parent and student portals/)).toBeTruthy()
    const cover = screen.getByRole('group', { name: /Cover picture/ })
    expect(within(cover).getByText('Optional')).toBeTruthy()
    expect(within(screen.getByRole('group', { name: 'School logo' })).queryByText('Optional')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Upload' })).toHaveLength(2)
    expect(screen.getByText('No logo yet')).toBeTruthy()
  })

  it('rejects an unsupported file type before uploading', async () => {
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    pick(logoInput(), pngFile('logo.gif', 100, 'image/gif'))
    expect((await screen.findByRole('alert')).textContent).toMatch(/not supported.*PNG, JPG or WebP/)
    expect(api.saveIdentity).not.toHaveBeenCalled()
  })

  it('rejects a logo over 2 MB and a cover over 3 MB, with the limit in the message', async () => {
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    pick(logoInput(), pngFile('big.png', 2 * MB + 1))
    expect((await screen.findByRole('alert')).textContent).toMatch(/2 MB or smaller/)
    pick(coverInput(), pngFile('bigcover.jpg', 3 * MB + 1, 'image/jpeg'))
    await waitFor(() => expect(screen.getAllByRole('alert').some((a) => /3 MB or smaller/.test(a.textContent ?? ''))).toBe(true))
    expect(api.saveIdentity).not.toHaveBeenCalled()
  })

  it('allows a cover between 2 and 3 MB (the cover limit is higher than the logo limit)', async () => {
    api.saveIdentity.mockResolvedValue({ ...EMPTY, cover_url: 'https://cdn.example/cover.jpg' })
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    const file = pngFile('cover.jpg', 2 * MB + 10, 'image/jpeg')
    pick(coverInput(), file)
    await waitFor(() => expect(api.saveIdentity).toHaveBeenCalledWith({ cover: file }))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('uploads a valid logo, shows a success toast and refreshes the branding query', async () => {
    api.saveIdentity.mockResolvedValue(WITH_LOGO)
    const { invalidate } = renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    const file = pngFile('crest.png', 5000)
    pick(logoInput(), file)
    await waitFor(() => expect(api.saveIdentity).toHaveBeenCalledWith({ logo: file }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('School logo updated.'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['branding'] })
    // the preview now shows the new logo and the button says Replace
    expect(await screen.findByAltText('Current school logo')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Replace' })).toBeTruthy()
  })

  it('accepts a dropped file', async () => {
    api.saveIdentity.mockResolvedValue(WITH_LOGO)
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    const file = pngFile('dropped.webp', 100, 'image/webp')
    fireEvent.drop(screen.getByTestId('identity-logo-zone'), { dataTransfer: { files: [file] } })
    await waitFor(() => expect(api.saveIdentity).toHaveBeenCalledWith({ logo: file }))
    // Let the save finish (its success notice) before the test ends, so it cannot leak into the next test.
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('shows the server message when the upload is refused', async () => {
    api.saveIdentity.mockRejectedValue(apiError(400, { logo: ['Image is too wide.'] }))
    renderWithClient(<SchoolIdentityCard />)
    await screen.findByRole('heading', { name: 'School logo' })
    pick(logoInput(), pngFile())
    expect((await screen.findByRole('alert')).textContent).toBe('Image is too wide.')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('asks before removing, does nothing on cancel, deletes on confirm', async () => {
    api.getIdentity.mockResolvedValue(WITH_LOGO)
    api.removeIdentityImage.mockResolvedValue(undefined)
    const user = userEvent.setup()
    const { invalidate } = renderWithClient(<SchoolIdentityCard />)
    await screen.findByAltText('Current school logo')

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(screen.getByText('Remove the school logo?')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(api.removeIdentityImage).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(api.removeIdentityImage).toHaveBeenCalledWith('logo'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('School logo removed.'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['branding'] })
  })

  it('falls back to "No logo yet" when the preview image is broken', async () => {
    api.getIdentity.mockResolvedValue(WITH_LOGO)
    renderWithClient(<SchoolIdentityCard />)
    fireEvent.error(await screen.findByAltText('Current school logo'))
    expect(screen.getByText('No logo yet')).toBeTruthy()
  })

  it('is read-only for group viewers: previews only, no upload or remove', async () => {
    mockReadOnly = true
    api.getIdentity.mockResolvedValue(WITH_LOGO)
    renderWithClient(<SchoolIdentityCard />)
    expect(await screen.findByAltText('Current school logo')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Upload' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Replace' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
    expect(screen.queryByLabelText('Choose a logo file')).toBeNull()
    expect(screen.getByText(/read-only access/)).toBeTruthy()
  })

  it('shows an error when the identity cannot be loaded', async () => {
    api.getIdentity.mockRejectedValue(new Error('boom'))
    renderWithClient(<SchoolIdentityCard />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load/)
  })
})
