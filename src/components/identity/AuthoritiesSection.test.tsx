import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { AuthoritiesSection } from './AuthoritiesSection'
import type { Authority } from '../../services/api/identityApi'
import { apiError, pngFile, renderWithClient } from './identityTestUtils'

let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({
  listAuthorities: vi.fn(),
  createAuthority: vi.fn(),
  updateAuthority: vi.fn(),
  deactivateAuthority: vi.fn(),
  setSignatureFromDataUrl: vi.fn(),
  setSignatureFromFile: vi.fn(),
}))
vi.mock('../../services/api/identityApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/identityApi')>()
  return { ...actual, identityApi: { ...actual.identityApi, ...api } }
})

const PRINCIPAL: Authority = {
  id: 'a1',
  name: 'Meera Sharma',
  designation: 'Principal',
  is_active: true,
  is_default: true,
  uses: ['report_card', 'certificate'],
  has_signature: true,
  signature_url: 'https://cdn.example/sig-a1.png?sig=abc',
  signed_at: '2026-12-01T10:00:00Z',
  signed_by_name: 'Admin',
}
const ACCOUNTANT: Authority = {
  id: 'a2',
  name: 'Ravi Nair',
  designation: 'Accountant',
  is_active: true,
  is_default: false,
  uses: ['receipt'],
  has_signature: false,
  signature_url: null,
  signed_at: null,
  signed_by_name: null,
}
const RETIRED: Authority = { ...ACCOUNTANT, id: 'a3', name: 'Old Head', designation: 'Former Principal', is_active: false, uses: [] }

const DATA_URL = 'data:image/png;base64,AAAA'

beforeEach(() => {
  vi.clearAllMocks()
  mockReadOnly = false
  api.listAuthorities.mockResolvedValue([PRINCIPAL, ACCOUNTANT, RETIRED])
  // jsdom has no canvas: a stub 2d context and a fixed PNG export
  const ctx = new Proxy({}, { get: () => vi.fn(), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(DATA_URL)
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
})
afterEach(() => vi.restoreAllMocks())

const card = (id: string) => screen.getByTestId(`authority-${id}`)

function draw() {
  const c = screen.getByTestId('signature-canvas')
  fireEvent.pointerDown(c, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 20, clientY: 40 })
  for (let i = 1; i <= 5; i++) {
    fireEvent.pointerMove(c, { pointerId: 1, pointerType: 'mouse', clientX: 20 + i * 30, clientY: 40 + (i % 2) * 20 })
  }
  fireEvent.pointerUp(c, { pointerId: 1, pointerType: 'mouse', clientX: 170, clientY: 60 })
}

describe('AuthoritiesSection list', () => {
  it('shows each signatory with used-for chips, default badge, signature thumbnail or a warning, and status', async () => {
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')

    const a1 = within(card('a1'))
    expect(a1.getByText('Principal')).toBeTruthy()
    expect(a1.getByText('Report cards')).toBeTruthy()
    expect(a1.getByText('Certificates')).toBeTruthy()
    expect(a1.getByText('Default')).toBeTruthy()
    expect(a1.getByText('Active')).toBeTruthy()
    expect((a1.getByAltText('Signature of Meera Sharma') as HTMLImageElement).src).toContain('sig-a1.png')
    expect(a1.queryByText('No signature yet')).toBeNull()

    const a2 = within(card('a2'))
    expect(a2.getByText('Fee receipts')).toBeTruthy()
    expect(a2.getByText('No signature yet')).toBeTruthy()
    expect(a2.queryByText('Default')).toBeNull()

    const a3 = within(card('a3'))
    expect(a3.getByText('Inactive')).toBeTruthy()
    expect(a3.getByRole('button', { name: 'Activate Old Head' })).toBeTruthy()
  })

  it('shows a message instead of a broken image when the thumbnail fails', async () => {
    renderWithClient(<AuthoritiesSection />)
    fireEvent.error(await screen.findByAltText('Signature of Meera Sharma'))
    expect(within(card('a1')).getByText(/could not be shown/)).toBeTruthy()
  })

  it('shows an empty state', async () => {
    api.listAuthorities.mockResolvedValue([])
    renderWithClient(<AuthoritiesSection />)
    expect(await screen.findByText(/No signatories yet/)).toBeTruthy()
  })
})

describe('AuthoritiesSection add and edit', () => {
  it('creates a signatory with the chosen documents and default flag', async () => {
    api.createAuthority.mockResolvedValue({ ...ACCOUNTANT, id: 'new' })
    const user = userEvent.setup()
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')
    await user.click(screen.getByRole('button', { name: 'Add signatory' }))

    const dialog = screen.getByRole('dialog', { name: 'Add signatory' })
    const idCards = within(dialog).getByLabelText(/ID cards/) as HTMLInputElement
    expect(idCards.disabled).toBe(true)
    expect(within(dialog).getByText('Coming soon')).toBeTruthy()

    // validation first
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Please enter the name.')).toBeTruthy()
    expect(within(dialog).getByText('Please enter the designation.')).toBeTruthy()
    expect(api.createAuthority).not.toHaveBeenCalled()

    await user.type(within(dialog).getByLabelText('Full name'), '  Asha Verma ')
    await user.type(within(dialog).getByLabelText('Designation'), 'Vice Principal')
    await user.click(within(dialog).getByLabelText('Certificates'))
    await user.click(within(dialog).getByLabelText(/Make this the default signatory/))
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(api.createAuthority).toHaveBeenCalledWith({
        name: 'Asha Verma',
        designation: 'Vice Principal',
        uses: ['report_card', 'certificate'],
        is_default: true,
      }),
    )
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Asha Verma was added.'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('edits a signatory and keeps an existing ID-card use that cannot be edited yet', async () => {
    api.listAuthorities.mockResolvedValue([{ ...PRINCIPAL, uses: ['report_card', 'id_card'] }])
    api.updateAuthority.mockResolvedValue(PRINCIPAL)
    const user = userEvent.setup()
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')
    await user.click(screen.getByRole('button', { name: 'Edit Meera Sharma' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit signatory' })
    const name = within(dialog).getByLabelText('Full name') as HTMLInputElement
    expect(name.value).toBe('Meera Sharma')
    await user.clear(name)
    await user.type(name, 'Dr. Meera Sharma')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(api.updateAuthority).toHaveBeenCalledWith('a1', {
        name: 'Dr. Meera Sharma',
        designation: 'Principal',
        uses: ['report_card', 'id_card'],
        is_default: true,
      }),
    )
  })

  it('shows the server error inside the dialog and keeps it open', async () => {
    api.createAuthority.mockRejectedValue(apiError(400, { name: ['A signatory with this name exists.'] }))
    const user = userEvent.setup()
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')
    await user.click(screen.getByRole('button', { name: 'Add signatory' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Full name'), 'X')
    await user.type(within(dialog).getByLabelText('Designation'), 'Y')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect((await within(dialog).findByText('A signatory with this name exists.')).getAttribute('role')).toBe('alert')
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})

describe('AuthoritiesSection signature capture', () => {
  async function openSignature(user: ReturnType<typeof userEvent.setup>, name: string) {
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')
    await user.click(screen.getByRole('button', { name }))
    return screen.getByRole('dialog')
  }

  it('saves a drawn signature as a data URL with consent', async () => {
    api.setSignatureFromDataUrl.mockResolvedValue({ ...ACCOUNTANT, has_signature: true })
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Add signature for Ravi Nair')
    expect(within(dialog).getByRole('tab', { name: 'Draw' }).getAttribute('aria-selected')).toBe('true')
    const save = within(dialog).getByRole('button', { name: 'Save signature' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)

    draw()
    // preview shows the drawn signature above the line with name and designation
    const preview = within(screen.getByTestId('signature-preview'))
    await waitFor(() => expect((preview.getByRole('img') as HTMLImageElement).src).toBe(DATA_URL))
    expect(preview.getByText('Ravi Nair')).toBeTruthy()
    expect(preview.getByText('Accountant')).toBeTruthy()
    expect(save.disabled).toBe(true) // still needs consent

    await user.click(
      within(dialog).getByLabelText('I confirm this is the signature of Ravi Nair and the school may place it on documents it issues.'),
    )
    expect(save.disabled).toBe(false)
    await user.click(save)

    await waitFor(() => expect(api.setSignatureFromDataUrl).toHaveBeenCalledWith('a2', DATA_URL, true))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Signature of Ravi Nair saved.'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(api.setSignatureFromFile).not.toHaveBeenCalled()
  })

  it('cannot be saved with consent but no signature, or a signature but no consent', async () => {
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Add signature for Ravi Nair')
    const save = within(dialog).getByRole('button', { name: 'Save signature' }) as HTMLButtonElement
    await user.click(within(dialog).getByLabelText(/I confirm this is the signature of Ravi Nair/))
    expect(save.disabled).toBe(true)
    await user.click(within(dialog).getByLabelText(/I confirm this is the signature of Ravi Nair/))
    draw()
    await waitFor(() => expect(within(screen.getByTestId('signature-preview')).getByRole('img')).toBeTruthy())
    expect(save.disabled).toBe(true)
    fireEvent.click(save)
    expect(api.setSignatureFromDataUrl).not.toHaveBeenCalled()
  })

  it('saves an uploaded signature file with consent as a form field value', async () => {
    api.setSignatureFromFile.mockResolvedValue({ ...ACCOUNTANT, has_signature: true })
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Add signature for Ravi Nair')
    await user.click(within(dialog).getByRole('tab', { name: 'Upload' }))
    const input = within(dialog).getByLabelText('Choose a signature picture')

    // client-side checks with friendly messages
    fireEvent.change(input, { target: { files: [pngFile('sig.pdf', 100, 'application/pdf')] } })
    expect((await within(dialog).findByRole('alert')).textContent).toMatch(/not supported/)
    fireEvent.change(input, { target: { files: [pngFile('sig.png', 2 * 1024 * 1024 + 1)] } })
    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toMatch(/2 MB or smaller/))

    const file = pngFile('sig.png', 4000)
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(within(dialog).getByAltText('Chosen signature picture')).toBeTruthy())
    expect(within(dialog).queryByRole('alert')).toBeNull()
    expect((within(screen.getByTestId('signature-preview')).getByRole('img') as HTMLImageElement).src).toBe('blob:preview')

    const save = within(dialog).getByRole('button', { name: 'Save signature' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    await user.click(within(dialog).getByLabelText(/I confirm this is the signature of Ravi Nair/))
    await user.click(save)
    await waitFor(() => expect(api.setSignatureFromFile).toHaveBeenCalledWith('a2', file, true))
    expect(api.setSignatureFromDataUrl).not.toHaveBeenCalled()
  })

  it('keeps the drawn strokes when switching to Upload and back, and offers Upload from the pad', async () => {
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Add signature for Ravi Nair')
    draw()
    await user.click(within(dialog).getByRole('button', { name: 'Upload a picture instead' }))
    expect(within(dialog).getByRole('tab', { name: 'Upload' }).getAttribute('aria-selected')).toBe('true')
    await user.click(within(dialog).getByRole('tab', { name: 'Draw' }))
    expect(within(dialog).getByRole('button', { name: 'Clear the whole signature' }).hasAttribute('disabled')).toBe(false)
  })

  it('asks before replacing an existing signature', async () => {
    api.setSignatureFromDataUrl.mockResolvedValue(PRINCIPAL)
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Replace signature for Meera Sharma')
    draw()
    await user.click(within(dialog).getByLabelText(/I confirm this is the signature of Meera Sharma/))
    const save = within(dialog).getByRole('button', { name: 'Save signature' })
    await waitFor(() => expect((save as HTMLButtonElement).disabled).toBe(false))

    await user.click(save)
    const confirmDialog = await screen.findByRole('alertdialog')
    expect(within(confirmDialog).getByText('Replace the existing signature?')).toBeTruthy()
    await user.click(within(confirmDialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(api.setSignatureFromDataUrl).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeTruthy() // the capture dialog stays open

    await user.click(screen.getByRole('button', { name: 'Save signature' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Replace signature' }))
    await waitFor(() => expect(api.setSignatureFromDataUrl).toHaveBeenCalledWith('a1', DATA_URL, true))
  })

  it('shows the server reason when a blank signature is rejected', async () => {
    api.setSignatureFromDataUrl.mockRejectedValue(apiError(400, { detail: 'The signature image is blank.' }))
    const user = userEvent.setup()
    const dialog = await openSignature(user, 'Add signature for Ravi Nair')
    draw()
    await user.click(within(dialog).getByLabelText(/I confirm this is the signature of Ravi Nair/))
    await user.click(within(dialog).getByRole('button', { name: 'Save signature' }))
    expect((await within(dialog).findByRole('alert')).textContent).toBe('The signature image is blank.')
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})

describe('AuthoritiesSection deactivate and read-only', () => {
  it('deactivates only after confirmation, and can reactivate', async () => {
    api.deactivateAuthority.mockResolvedValue(undefined)
    api.updateAuthority.mockResolvedValue({ ...RETIRED, is_active: true })
    const user = userEvent.setup()
    renderWithClient(<AuthoritiesSection />)
    await screen.findByText('Meera Sharma')

    await user.click(screen.getByRole('button', { name: 'Deactivate Ravi Nair' }))
    let dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Deactivate Ravi Nair?')).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(api.deactivateAuthority).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Deactivate Ravi Nair' }))
    dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }))
    await waitFor(() => expect(api.deactivateAuthority).toHaveBeenCalledWith('a2'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Ravi Nair was deactivated.'))

    await user.click(screen.getByRole('button', { name: 'Activate Old Head' }))
    await waitFor(() => expect(api.updateAuthority).toHaveBeenCalledWith('a3', { is_active: true }))
  })

  it('read-only: lists signatories but offers no add, edit, signature or deactivate', async () => {
    mockReadOnly = true
    renderWithClient(<AuthoritiesSection />)
    expect(await screen.findByText('Meera Sharma')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add signatory' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Edit / })).toBeNull()
    expect(screen.queryByRole('button', { name: /signature for/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Deactivate / })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Activate / })).toBeNull()
    expect(screen.getByText(/read-only access/)).toBeTruthy()
  })
})
