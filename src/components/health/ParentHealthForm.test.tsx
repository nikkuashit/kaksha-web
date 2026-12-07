import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ParentHealthForm } from './ParentHealthForm'
import { healthApi } from '@/services/api/healthApi'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const base = {
  student_id: 's1', has_record: false, blood_group: 'B+', verified: false, verified_at: null,
  submitted_by_parent: false, last_parent_update_at: null, needs_verification: false,
  allergies: [], conditions: [], regular_medication: [], dietary_notes: '', vision_hearing_notes: '',
  emergency_doctor_name: '', emergency_doctor_phone: '', preferred_hospital: '', insurance_note: '',
  emergency_instructions: '', parent_consent_to_treat: false,
}

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><ParentHealthForm childId="s1" /></QueryClientProvider>)
}

describe('ParentHealthForm', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('explains who sees the data and saves', async () => {
    vi.spyOn(healthApi, 'getMyChildRecord').mockResolvedValue(base)
    const save = vi.spyOn(healthApi, 'saveMyChildRecord').mockResolvedValue({ ...base, has_record: true })
    renderForm()
    expect(await screen.findByText(/Teachers who teach your child see only a short/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: /Add allergy/ }))
    await userEvent.type(screen.getByLabelText('Allergy 1 name'), 'Peanuts')
    await userEvent.click(screen.getByRole('button', { name: /Save health information/ }))
    await waitFor(() => expect(save).toHaveBeenCalled())
    expect(save.mock.calls[0][1].allergies?.[0].name).toBe('Peanuts')
  })

  it('blocks an invalid phone without calling the API', async () => {
    vi.spyOn(healthApi, 'getMyChildRecord').mockResolvedValue(base)
    const save = vi.spyOn(healthApi, 'saveMyChildRecord')
    renderForm()
    await userEvent.type(await screen.findByLabelText('Doctor phone'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: /Save health information/ }))
    expect(await screen.findByText('Enter a valid phone number.')).toBeTruthy()
    expect(save).not.toHaveBeenCalled()
  })

  it('shows a server error', async () => {
    vi.spyOn(healthApi, 'getMyChildRecord').mockResolvedValue(base)
    vi.spyOn(healthApi, 'saveMyChildRecord').mockRejectedValue(new Error('net'))
    renderForm()
    await userEvent.click(await screen.findByRole('button', { name: /Save health information/ }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not save/)
  })

  it('shows an error state when loading fails', async () => {
    vi.spyOn(healthApi, 'getMyChildRecord').mockRejectedValue(new Error('x'))
    renderForm()
    expect(await screen.findByText(/Could not load health information/)).toBeTruthy()
  })
})
