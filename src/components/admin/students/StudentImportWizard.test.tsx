import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StudentImportWizard } from './StudentImportWizard'

const svc = vi.hoisted(() => ({
  downloadTemplate: vi.fn(),
  preview: vi.fn(),
  commit: vi.fn(),
  commitAll: vi.fn(),
}))
const saved = vi.hoisted(() => ({ saveBlob: vi.fn(), saveCredentialsCsv: vi.fn() }))
vi.mock('../../../services/api/studentImportApi', async (orig) => ({
  ...(await orig<typeof import('../../../services/api/studentImportApi')>()),
  studentImportService: svc,
  ...saved,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const noop = vi.fn()
const row = (n: number, status: string, errors: { field: string; message: string }[] = []) => ({
  row: n, status, action: status === 'error' ? 'error' : 'create', errors, warnings: [],
  data: { first_name: `S${n}`, last_name: 'K', admission_number: `A${n}` }, section_label: '5 - A',
  parent: { match: 'new', name: 'Ram K' },
})
const previewData = {
  token: 'tok', job_id: 'j', ignored_columns: [],
  summary: { total: 2, valid: 1, errors: 1, warnings: 0, skipped: 0, to_create: 1, to_update: 0, new_parents: 1, existing_parents: 0 },
  rows: [row(2, 'ok'), row(3, 'error', [{ field: 'gender', message: 'Gender must be male, female or other' }])],
}
const commitData = {
  job_id: 'j', status: 'completed', dry_run: false, offset: 0, next_offset: 2, done: true, total: 2, token: null,
  summary: { ...previewData.summary, created: 1, updated: 0, skipped: 0, failed: 0, parents_created: 1, parents_linked: 1 },
  rows: [], credentials_filename: 'logins.csv', credentials_csv: 'a,b\n1,2\n',
}
const finished = (over = {}) => ({
  last: { ...commitData, summary_so_far: commitData.summary }, rows: [], credentialsCsv: 'a,b\n1,2\n',
  filename: 'logins.csv', cancelled: false, error: null, ...over,
})

async function toPreview(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText('Student file'), new File(['x'], 's.csv', { type: 'text/csv' }))
  await user.click(screen.getByRole('button', { name: /check file/i }))
}

describe('StudentImportWizard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('disables the check button until a file is chosen and downloads the template', async () => {
    svc.downloadTemplate.mockResolvedValue(new Blob(['x']))
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} />)
    expect((screen.getByRole('button', { name: /check file/i }) as HTMLButtonElement).disabled).toBe(true)
    await user.click(screen.getByRole('button', { name: /excel template/i }))
    expect(svc.downloadTemplate).toHaveBeenCalledWith('xlsx')
    await waitFor(() => expect(saved.saveBlob).toHaveBeenCalled())
  })

  it('rejects wrong file types client-side', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<StudentImportWizard isOpen onClose={noop} />)
    await user.upload(screen.getByLabelText('Student file'), new File(['x'], 'a.pdf'))
    expect((await screen.findByRole('alert')).textContent).toMatch(/only .xlsx and .csv/i)
    expect(svc.preview).not.toHaveBeenCalled()
  })

  it('shows the preview summary, filters to errors only, and confirms', async () => {
    svc.preview.mockResolvedValue(previewData)
    svc.commitAll.mockResolvedValue(finished())
    const onImported = vi.fn()
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} onImported={onImported} />)
    await toPreview(user)
    expect(await screen.findByText('Gender must be male, female or other')).toBeTruthy()
    expect(screen.getByText('A2')).toBeTruthy()
    await user.click(screen.getByLabelText(/errors only/i))
    expect(screen.queryByText('A2')).toBeNull()
    expect(screen.getByText('A3')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /import 1 student/i }))
    expect(svc.commitAll).toHaveBeenCalledWith('tok', expect.objectContaining({ updateExisting: false }))
    const sheet = await screen.findByRole('button', { name: /download parent login sheet/i })
    expect(onImported).toHaveBeenCalled()
    await user.click(sheet)
    expect(saved.saveCredentialsCsv).toHaveBeenCalledWith('a,b\n1,2\n', 'logins.csv')
  })

  it('shows the API error when the upload is rejected', async () => {
    const { AxiosError } = await import('axios')
    svc.preview.mockRejectedValue(
      Object.assign(new AxiosError('bad'), { response: { status: 400, data: { error: 'Missing required column(s): grade.' } } })
    )
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} />)
    await toPreview(user)
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/missing required column/i)).toBeTruthy()
  })

  it('blocks import when no row is valid', async () => {
    svc.preview.mockResolvedValue({ ...previewData, summary: { ...previewData.summary, valid: 0 } })
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} />)
    await toPreview(user)
    const btn = (await screen.findByRole('button', { name: /import 0 students/i })) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
  })

  it('shows progress while chunks run and a Cancel that stops the loop', async () => {
    svc.preview.mockResolvedValue(previewData)
    let release: (v: unknown) => void = noop
    svc.commitAll.mockImplementation(async (_t, opts) => {
      opts.onProgress({ ...commitData, next_offset: 1, total: 2, done: false })
      await new Promise((r) => { release = r })
      expect(opts.shouldStop()).toBe(true)
      return finished({ cancelled: true, last: { ...commitData, next_offset: 1, done: false, summary_so_far: commitData.summary } })
    })
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} />)
    await toPreview(user)
    await user.click(await screen.findByRole('button', { name: /import 1 student/i }))
    const bar = await screen.findByRole('progressbar')
    expect(bar.getAttribute('aria-valuenow')).toBe('1')
    expect(screen.getByText(/1 of 2 rows/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    release(null)
    expect(await screen.findByText('Import stopped')).toBeTruthy()
    expect(screen.getByText(/stopped after 1 of 2 rows/i)).toBeTruthy()
  })

  it('keeps partial results and the login sheet when a chunk fails', async () => {
    svc.preview.mockResolvedValue(previewData)
    svc.commitAll.mockResolvedValue(finished({ error: new Error('x'), cancelled: true }))
    const user = userEvent.setup()
    render(<StudentImportWizard isOpen onClose={noop} />)
    await toPreview(user)
    await user.click(await screen.findByRole('button', { name: /import 1 student/i }))
    expect(await screen.findByRole('button', { name: /download parent login sheet/i })).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toMatch(/already imported are kept/i)
  })
})
