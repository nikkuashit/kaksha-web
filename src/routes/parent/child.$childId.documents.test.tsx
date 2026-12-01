/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-empty-function, no-empty-function, @typescript-eslint/no-unnecessary-type-assertion */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Route } from './child.$childId.documents'
import { getChildDocuments } from '../../services/api/parentDashboardApi'
import axios from 'axios'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../services/api/parentDashboardApi', () => ({ getChildDocuments: vi.fn() }))
vi.mock('axios')
vi.mock('../../components/parent/ChildSubPage', () => ({
  ChildSubPage: ({ title, isLoading, isError, children }: { title: string; isLoading: boolean; isError: boolean; children: React.ReactNode }) => (
    <div><h1>{title}</h1>{isLoading ? 'loading' : isError ? 'error' : children}</div>
  ),
}))

const DOCS = {
  report_cards: [{ id: 'r1', term: 'Term 1', academic_year: '2026-27', download_path: '/academics/parent-dashboard/documents/s1/report-card/r1/pdf/' }],
  certificates: [{ id: 'c1', title: 'Bonafide', issued_date: '2026-05-01', download_path: '/c/pdf/' }],
  id_card: { card_number: 'KAK-1', status: 'printed', download_path: '/id/pdf/' },
  receipts: [{ payment_id: 'p1', receipt_number: 'RCP-1', amount: '400.00', payment_date: '2026-06-01', download_path: '/fees/payments/p1/receipt_pdf/' }],
}

function renderPage() {
  const Page = Route.options.component as React.ComponentType
  vi.spyOn(Route, 'useParams').mockReturnValue({ childId: 's1' } as never)
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><Page /></QueryClientProvider>)
}

describe('child documents page', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the four groups and downloads via the helper', async () => {
    vi.mocked(getChildDocuments).mockResolvedValue(DOCS)
    renderPage()
    expect(await screen.findByText('Term 1')).toBeTruthy()
    expect(screen.getByText('Bonafide')).toBeTruthy()
    expect(screen.getByText('KAK-1')).toBeTruthy()
    vi.mocked(axios.get).mockResolvedValue({ data: new Blob(['%PDF']), headers: {} })
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await userEvent.click(screen.getByRole('button', { name: /Receipt \(PDF\)/ }))
    expect(vi.mocked(axios.get).mock.calls[0][0]).toContain('/fees/payments/p1/receipt_pdf/')
  })

  it('shows empty states', async () => {
    vi.mocked(getChildDocuments).mockResolvedValue({ report_cards: [], certificates: [], id_card: null, receipts: [] })
    renderPage()
    expect(await screen.findByText('No ID card issued yet.')).toBeTruthy()
    expect(screen.getByText('No published report cards yet.')).toBeTruthy()
  })
})
