import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { downloadCertificate } from '../../../services/api/certificatesApi'
import { Route } from './issued'

const { list, getCertificate, revokeCertificate } = vi.hoisted(() => {
  const base = {
    student: 's', student_name: 'Asha', template: 't', certificate_type: 'bonafide',
    certificate_type_display: 'Bonafide', issued_date: '2026-01-01', valid_until: null,
    is_expired: false, verification_count: 0, created_at: '2026-01-01',
  }
  return {
    list: [
      { ...base, id: 'c-valid', certificate_number: 'N-1', is_valid: true },
      { ...base, id: 'c-revoked', certificate_number: 'N-2', is_valid: false, revoked_at: '2026-02-01T00:00:00Z', revocation_reason: 'Wrong name' },
    ],
    getCertificate: vi.fn(),
    revokeCertificate: vi.fn().mockResolvedValue({}),
  }
})

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('../../../services/api/certificatesApi', () => ({
  getCertificates: vi.fn().mockResolvedValue({ count: 2, results: list }),
  getCertificate,
  revokeCertificate,
  downloadCertificate: vi.fn(),
}))

function renderPage() {
  const Page = Route.options.component as React.ComponentType
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Page /></QueryClientProvider>)
}

describe('admin issued certificates', () => {
  beforeEach(() => {
    getCertificate.mockReset()
    revokeCertificate.mockClear()
  })

  it('shows revoked list rows as revoked (no download, reason shown)', async () => {
    renderPage()
    await screen.findByText('#N-2')
    expect(screen.getByText('Wrong name')).toBeTruthy()
    // only the valid certificate offers Download / Revoke
    expect(screen.getAllByText('Download').length).toBe(1)
    expect(screen.getAllByText('Revoke').length).toBe(1)
  })

  it('downloads the plain certificate by default and a stamped draft when asked', async () => {
    vi.mocked(downloadCertificate).mockResolvedValue(new Blob(['x']))
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('#N-1')
    await user.click(screen.getByText('Download'))
    await waitFor(() => expect(downloadCertificate).toHaveBeenLastCalledWith('c-valid', undefined))
    await user.click(screen.getByLabelText(/Mark as draft/))
    await user.click(screen.getByText('Download'))
    await waitFor(() => expect(downloadCertificate).toHaveBeenLastCalledWith('c-valid', { enabled: true, text: 'DRAFT' }))
  })

  it('fetches the detail record for the viewer', async () => {
    getCertificate.mockResolvedValue({ ...list[0], rendered_content: '<p>Full body</p>', qr_code_image: '', verification_url: '', verification_code: 'abc' })
    renderPage()
    await screen.findByText('#N-1')
    fireEvent.click(screen.getAllByText('View')[0])
    await screen.findByText('Full body')
    expect(getCertificate).toHaveBeenCalledWith('c-valid')
  })

  it('revokes through a confirm dialog with a required reason (no window.prompt)', async () => {
    const prompt = vi.spyOn(window, 'prompt')
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('#N-1')
    await user.click(screen.getByText('Revoke'))
    const confirmBtn = screen.getByRole('button', { name: 'Revoke certificate' }) as HTMLButtonElement
    expect(confirmBtn.disabled).toBe(true)
    await user.type(screen.getByLabelText(/Reason for revocation/), 'Issued in error')
    await user.click(confirmBtn)
    await waitFor(() => expect(revokeCertificate).toHaveBeenCalledWith('c-valid', { reason: 'Issued in error' }))
    expect(prompt).not.toHaveBeenCalled()
  })
})
