/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { complianceApi } from '../../services/api/complianceApi'
import { ReportCardFormatCard } from './ReportCardFormatCard'
import { ReportCardFormatSelect } from './ReportCardFormatSelect'
import { UdiseExport } from './UdiseExport'
import { CertificateRegister } from './CertificateRegister'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock('../../services/api/complianceApi', async () => {
  const actual = await vi.importActual<typeof import('../../services/api/complianceApi')>('../../services/api/complianceApi')
  return {
    ...actual,
    complianceApi: {
      getFormatSettings: vi.fn(),
      updateFormatSettings: vi.fn(),
      validateUdise: vi.fn(),
      downloadUdise: vi.fn(),
      listRegister: vi.fn(),
      getSeries: vi.fn(),
      cancel: vi.fn(),
      downloadCertificatePdf: vi.fn(),
      downloadRegister: vi.fn(),
    },
  }
})
vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getStudents: vi.fn() } }))

const api = vi.mocked(complianceApi)

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('ReportCardFormatSelect', () => {
  it('offers a school-default option and reports changes', async () => {
    const onChange = vi.fn()
    render(<ReportCardFormatSelect board="" language="" onChange={onChange} />)
    const boards = screen.getAllByRole('combobox')[0] as HTMLSelectElement
    expect(boards.options[0].value).toBe('')
    await userEvent.selectOptions(boards, 'cbse')
    expect(onChange).toHaveBeenCalledWith({ board: 'cbse', language: '' })
  })

  it('has no blank option in settings mode', () => {
    render(<ReportCardFormatSelect allowDefault={false} board="icse" language="en" onChange={vi.fn()} />)
    const boards = screen.getAllByRole('combobox')[0] as HTMLSelectElement
    expect(Array.from(boards.options).map((o) => o.value)).toEqual(['generic', 'cbse', 'icse', 'state'])
  })
})

describe('ReportCardFormatCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('loads, edits and saves the board and language', async () => {
    api.getFormatSettings.mockResolvedValue({ report_card_board: 'generic', report_card_language: 'en' })
    api.updateFormatSettings.mockResolvedValue({ report_card_board: 'cbse', report_card_language: 'en_hi' })
    wrap(<ReportCardFormatCard />)
    const [board, language] = (await screen.findAllByRole('combobox')) as HTMLSelectElement[]
    await userEvent.selectOptions(board, 'cbse')
    await userEvent.selectOptions(language, 'en_hi')
    await userEvent.click(screen.getByRole('button', { name: /save format/i }))
    await waitFor(() =>
      expect(api.updateFormatSettings).toHaveBeenCalledWith({ report_card_board: 'cbse', report_card_language: 'en_hi' })
    )
  })

  it('shows an error when loading fails', async () => {
    api.getFormatSettings.mockRejectedValue(new Error('x'))
    wrap(<ReportCardFormatCard />)
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})

describe('UdiseExport', () => {
  beforeEach(() => vi.resetAllMocks())

  it('always shows the not-official notice and lists missing fields per student', async () => {
    api.validateUdise.mockResolvedValue({
      notice: 'n', total: 2, complete: 1, incomplete: 1,
      issues: [{ student_id: 's1', name: 'Asha Rao', admission_number: 'A1', class_name: 'Class 5', section: 'A',
        missing: ['religion'], missing_labels: ['Religion', 'Mother tongue'] }],
    })
    wrap(<UdiseExport />)
    expect(screen.getByRole('note').textContent).toMatch(/not an official/i)
    expect(await screen.findByText(/Asha Rao/)).toBeTruthy()
    expect(screen.getByText('Religion, Mother tongue')).toBeTruthy()
  })

  it('downloads with the only-complete choice', async () => {
    api.validateUdise.mockResolvedValue({ notice: 'n', total: 0, complete: 0, incomplete: 0, issues: [] })
    api.downloadUdise.mockResolvedValue(undefined)
    wrap(<UdiseExport />)
    await userEvent.click(await screen.findByRole('checkbox', { name: /only students with complete/i }))
    await userEvent.click(screen.getByRole('button', { name: /download csv/i }))
    await waitFor(() => expect(api.downloadUdise).toHaveBeenCalledWith({ file_format: 'csv', only_complete: true }))
  })
})

describe('CertificateRegister', () => {
  beforeEach(() => vi.resetAllMocks())
  const cert = {
    id: 'c1', cert_type: 'tc' as const, cert_type_display: 'Transfer Certificate', number: 'TC-2026-27-0001', serial: 1,
    student: 's1', student_name: 'Asha Rao', admission_number: 'A1', academic_year_name: '2026-27',
    issue_date: '2026-12-01', reason: '', last_class: '', conduct: 'Good', remarks: '', is_duplicate: false,
    duplicate_of: null, dues_amount: '0.00', dues_acknowledged: false, status: 'issued' as const, cancel_reason: '',
  }

  it('lists entries, locks the prefix after issuing and requires a cancel reason', async () => {
    api.listRegister.mockResolvedValue([cert])
    api.getSeries.mockResolvedValue([{ cert_type: 'tc', academic_year: 'y', academic_year_name: '2026-27', prefix: 'TC', last_number: 1 }])
    api.cancel.mockResolvedValue({ ...cert, status: 'cancelled' })
    wrap(<CertificateRegister />)
    expect(await screen.findByText('TC-2026-27-0001')).toBeTruthy()
    expect((screen.getByLabelText('tc-prefix') as HTMLInputElement).disabled).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }))
    const dialog = await screen.findByRole('dialog')
    const confirm: HTMLButtonElement = within(dialog).getByRole('button', { name: /^cancel$/i })
    expect(confirm.disabled).toBe(true)
    await userEvent.type(screen.getByLabelText(/reason for cancelling/i), 'wrong DOB')
    expect(confirm.disabled).toBe(false)
    await userEvent.click(confirm)
    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith('c1', 'wrong DOB'))
  })

  it('shows the empty state', async () => {
    api.listRegister.mockResolvedValue([])
    api.getSeries.mockResolvedValue([])
    wrap(<CertificateRegister />)
    expect(await screen.findByText(/no certificates in the register/i)).toBeTruthy()
  })
})
