/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { complianceApi } from '../../services/api/complianceApi'
import { apiError } from '../identity/identityTestUtils'
import { UdiseExport } from './UdiseExport'

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock('sonner', () => ({ toast }))
vi.mock('../../services/api/complianceApi', async () => {
  const actual = await vi.importActual<typeof import('../../services/api/complianceApi')>('../../services/api/complianceApi')
  return { ...actual, complianceApi: { validateUdise: vi.fn(), downloadUdise: vi.fn(), getProfile: vi.fn(), saveProfile: vi.fn() } }
})

const api = vi.mocked(complianceApi)
const PROFILE = {
  social_category: 'obc' as const, religion: 'Hindu', mother_tongue: 'Hindi', disability: 'none', is_bpl: false, is_rte: true,
  rte_reference_no: 'R-77', previous_school: '', aadhaar_last4: '', id_consent: false, id_consent_on: null,
  id_consent_source: '' as const, id_consent_withdrawn_on: null,
}

async function openDialog() {
  api.validateUdise.mockResolvedValue({
    notice: 'n', total: 1, complete: 0, incomplete: 1,
    issues: [{ student_id: 's1', name: 'Asha Rao', admission_number: 'A1', class_name: 'Class 5', section: 'A', missing: ['religion'], missing_labels: ['Religion'] }],
  })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={qc}><UdiseExport /></QueryClientProvider>)
  await userEvent.click(await screen.findByRole('button', { name: 'Fix' }))
  await screen.findByTestId('rte-readonly')
}

describe('statutory profile dialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows RTE as read-only text with its reference, never as a checkbox', async () => {
    api.getProfile.mockResolvedValue(PROFILE)
    await openDialog()
    expect(screen.getByTestId('rte-readonly').textContent).toMatch(/Yes \(reference R-77\)/)
    expect(screen.queryByRole('checkbox', { name: /RTE admission/i })).toBeNull()
  })

  it('asks for the consent first, then source, date and the last 4 digits only', async () => {
    api.getProfile.mockResolvedValue(PROFILE)
    api.saveProfile.mockResolvedValue({ ...PROFILE, id_consent: true, aadhaar_last4: '1234' })
    const user = userEvent.setup()
    await openDialog()
    expect(screen.queryByLabelText('Last 4 digits')).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: /parent has agreed/i }))
    await user.selectOptions(screen.getByLabelText('Where was the consent taken?'), 'paper')
    const box = screen.getByLabelText('Last 4 digits') as HTMLInputElement
    await user.type(box, '12ab3456')
    expect(box.value).toBe('1234')                        // letters and extra digits cannot be typed
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.saveProfile).toHaveBeenCalled())
    const sent = api.saveProfile.mock.calls[0][1] as Record<string, unknown>
    expect(sent).toMatchObject({ id_consent: true, id_consent_source: 'paper', aadhaar_last4: '1234' })
    expect('is_rte' in sent || 'rte_reference_no' in sent || 'id_consent_withdrawn_on' in sent).toBe(false)
  })

  it("shows the server's reason when it refuses", async () => {
    api.getProfile.mockResolvedValue(PROFILE)
    api.saveProfile.mockRejectedValue(apiError(400, { aadhaar_last4: ["Record the parent's consent before saving an ID number."] }))
    const user = userEvent.setup()
    await openDialog()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Record the parent's consent before saving an ID number."))
  })

  it('withdraws consent only after confirming, and clears the digits', async () => {
    api.getProfile.mockResolvedValue({ ...PROFILE, id_consent: true, id_consent_source: 'paper', id_consent_on: '2026-12-01', aadhaar_last4: '9876' })
    api.saveProfile.mockResolvedValue({ ...PROFILE, id_consent_withdrawn_on: '2026-12-20' })
    const user = userEvent.setup()
    await openDialog()
    await user.click(screen.getByRole('button', { name: 'Withdraw consent' }))
    expect(api.saveProfile).not.toHaveBeenCalled()
    const buttons = await screen.findAllByRole('button', { name: 'Withdraw consent' })
    await user.click(buttons[buttons.length - 1])
    await waitFor(() => expect(api.saveProfile).toHaveBeenCalledWith('s1', { id_consent: false }))
    expect(await screen.findByText(/Consent withdrawn on 2026-12-20/)).toBeTruthy()
  })
})
