import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { EMPTY_FORM, healthApi, vaccinationStatus, healthErrorMessage, toFormValues, validateHealthForm } from './healthApi'

vi.mock('axios', async (orig) => {
  const actual = await orig<typeof import('axios')>()
  return { default: { ...actual.default, get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), isAxiosError: actual.default.isAxiosError } }
})
const mocked = vi.mocked(axios, true)

describe('healthApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('uses the parent endpoint for my child', async () => {
    mocked.patch.mockResolvedValue({ data: { has_record: true } })
    await healthApi.saveMyChildRecord('s1', { dietary_notes: 'x' })
    expect(mocked.patch.mock.calls[0][0]).toContain('/health/my-children/s1/record/')
    expect(mocked.patch.mock.calls[0][1]).toEqual({ dietary_notes: 'x' })
  })

  it('passes the vaccination id as a query param on delete', async () => {
    mocked.delete.mockResolvedValue({})
    await healthApi.deleteVaccination('s1', 'v1')
    expect(mocked.delete.mock.calls[0][1]).toMatchObject({ params: { id: 'v1' } })
  })

  it('downloads the emergency list as a blob and reads the filename', async () => {
    mocked.get.mockResolvedValue({ data: new Blob(['x']), headers: { 'content-disposition': 'attachment; filename="emergency-list-20261207.csv"' } })
    const r = await healthApi.downloadEmergencyList('sec', 'csv')
    expect(r.filename).toBe('emergency-list-20261207.csv')
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { format: 'csv' }, responseType: 'blob' })
  })

  it('parent vaccinations use the read endpoint and keep only whitelisted fields', async () => {
    mocked.get.mockResolvedValue({ data: [{ id: 'v', vaccine_name: 'BCG', dose_number: 1, date_given: '2026-01-01', due_date: null, note: 'private', created_at: 'x' }] })
    const rows = await healthApi.myChildVaccinations('s1')
    expect(mocked.get.mock.calls[0][0]).toContain('/health/students/s1/vaccinations/')
    expect(rows[0]).toEqual({ id: 'v', vaccine_name: 'BCG', dose_number: 1, date_given: '2026-01-01', due_date: null, next_due_date: null })
  })

  it('classifies vaccination status', () => {
    const t = '2026-06-01'
    expect(vaccinationStatus({ date_given: null, due_date: '2026-05-31' }, t)).toBe('overdue')
    expect(vaccinationStatus({ date_given: null, due_date: '2026-06-30' }, t)).toBe('due_soon')
    expect(vaccinationStatus({ date_given: null, due_date: '2026-09-01' }, t)).toBe('upcoming')
    expect(vaccinationStatus({ date_given: '2026-01-01', due_date: null, next_due_date: '2026-06-20' }, t)).toBe('due_soon')
    expect(vaccinationStatus({ date_given: '2026-01-01', due_date: null, next_due_date: null }, t)).toBe('done')
  })

  it('tolerates paginated lists', async () => {
    mocked.get.mockResolvedValue({ data: { results: [{ id: 'a' }] } })
    expect(await healthApi.listSickBay('s1')).toHaveLength(1)
  })
})

describe('validateHealthForm', () => {
  it('accepts the empty form', () => expect(validateHealthForm(EMPTY_FORM)).toEqual({}))
  it('requires names and a valid phone', () => {
    const v = toFormValues({
      allergies: [{ name: ' ', severity: 'mild', reaction: '', note: '' }],
      emergency_doctor_phone: 'abc',
    })
    const e = validateHealthForm(v)
    expect(e.allergies).toBeTruthy()
    expect(e.emergency_doctor_phone).toBeTruthy()
  })
  it('caps lists at 20', () => {
    const many = Array.from({ length: 21 }, () => ({ name: 'x', severity: 'mild' as const, reaction: '', note: '' }))
    expect(validateHealthForm({ ...EMPTY_FORM, allergies: many }).allergies).toMatch(/20/)
  })
})

describe('healthErrorMessage', () => {
  it('hides existence on 403/404 and flattens 400 field errors', () => {
    const mk = (status: number, data: unknown) => Object.assign(new Error('x'), { isAxiosError: true, response: { status, data } })
    expect(healthErrorMessage(mk(404, {}))).toMatch(/do not have access/)
    expect(healthErrorMessage(mk(400, { emergency_doctor_phone: ['Enter a valid phone number.'] }))).toBe(
      'emergency doctor phone: Enter a valid phone number.',
    )
    expect(healthErrorMessage(new Error('net'))).toMatch(/Could not save/)
  })
})
