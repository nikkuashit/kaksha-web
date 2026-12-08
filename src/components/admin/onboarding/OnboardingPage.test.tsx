import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '../../../lib/i18n'
import { OnboardingPage } from './OnboardingPage'

const svc = vi.hoisted(() => ({
  listDatasets: vi.fn(), downloadWorkbook: vi.fn(), downloadDatasetTemplate: vi.fn(), upload: vi.fn(),
  commitAll: vi.fn(), downloadErrors: vi.fn(), cancel: vi.fn(),
}))
const saved = vi.hoisted(() => ({ saveBlob: vi.fn() }))
vi.mock('../../../services/api/onboardingApi', async (orig) => ({
  ...(await orig<typeof import('../../../services/api/onboardingApi')>()),
  onboardingService: svc,
  ...saved,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ds = (key: string, label: string, extra = {}) => ({
  key, label, description: `${label} desc`, feeds: 'Reports', sheet_name: label, order: 1, depends_on: [],
  soft_depends_on: [], natural_key: [], module_link: `/admin/${key}`, columns: [], existing_count: 0,
  last_import: null, dependencies_met: true, missing_dependencies: [], ...extra,
})
const counts = (over = {}) => ({ total: 2, create: 1, update: 0, unchanged: 0, errors: 1, warnings: 0, example_ignored: 0, ...over })
const run = (over = {}) => ({
  id: 'r1', filename: 'f.xlsx', file_type: 'xlsx', status: 'validated', valid_only: false, order: ['academic_year'],
  labels: { academic_year: 'Academic years' }, datasets: { academic_year: counts() }, sheet_errors: {}, ignored_columns: {},
  warnings: [], totals: { total: 2, create: 1, update: 0, unchanged: 0, errors: 1, warnings: 0, sheet_errors: 0 },
  commit: { next_offset: 0, total: 2, done: false, summary: {} }, issues_truncated: false,
  issues: [{ sheet: 'academic_year', row: 4, action: 'error', errors: [{ column: 'end_date', message: 'End must be after start.' }], warnings: [], data: {} }],
  ...over,
})

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><OnboardingPage /></QueryClientProvider>)
}

describe('OnboardingPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    svc.listDatasets.mockResolvedValue([ds('academic_year', 'Academic years', { existing_count: 3 }), ds('classes_sections', 'Classes', { dependencies_met: false, missing_dependencies: ['academic_year'] })])
  })

  it('shows the checklist with status and downloads the full workbook', async () => {
    svc.downloadWorkbook.mockResolvedValue(new Blob(['x']))
    const user = userEvent.setup()
    renderPage()
    expect(await screen.findByText('3 records')).toBeTruthy()
    expect(screen.getByText('Not started')).toBeTruthy()
    expect(screen.getByText(/Needs first: Academic years/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /download full workbook/i }))
    await waitFor(() => expect(saved.saveBlob).toHaveBeenCalled())
  })

  it('shows an error state with retry when datasets fail to load', async () => {
    svc.listDatasets.mockRejectedValue(new Error('x'))
    renderPage()
    expect(await screen.findByText(/could not load the setup steps/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
  })

  it('uploads, reviews errors, confirms and imports valid rows', async () => {
    svc.upload.mockResolvedValue(run())
    svc.commitAll.mockImplementation(async (_id, opts) => {
      opts.onProgress({ next_offset: 2, total: 2 })
      return { last: { id: 'r1', done: true, labels: { academic_year: 'Academic years' }, commit: { summary: { academic_year: { created: 1, updated: 0, unchanged: 0, failed: 1, skipped: 0 } } } }, cancelled: false, error: null }
    })
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('3 records')
    await user.upload(screen.getByLabelText('Upload filled workbook'), new File(['x'], 'f.xlsx'))
    expect(await screen.findByText('End must be after start.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /download error report/i })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /import valid rows/i }))
    expect(screen.getByText(/Nothing will be deleted/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /import now/i }))
    expect(await screen.findByText('Import finished')).toBeTruthy()
    expect(svc.commitAll.mock.calls[0][1]).toMatchObject({ validOnly: true })
    expect(screen.getByRole('link', { name: /open academic years/i })).toBeTruthy()
  })

  it('rejects wrong file types without calling the API', async () => {
    const user = userEvent.setup({ applyAccept: false })
    renderPage()
    await screen.findByText('3 records')
    await user.upload(screen.getByLabelText('Upload filled workbook'), new File(['x'], 'f.pdf'))
    expect(await screen.findByText(/choose an .xlsx or .csv/i)).toBeTruthy()
    expect(svc.upload).not.toHaveBeenCalled()
  })

  it('shows the API message when upload fails', async () => {
    svc.upload.mockRejectedValue({ isAxiosError: true, response: { status: 400, data: { error: 'Missing required column(s): Class.' } } })
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('3 records')
    await user.upload(screen.getByLabelText('Upload filled workbook'), new File(['x'], 'f.csv'))
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
  })
})
