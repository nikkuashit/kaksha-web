import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from '../../../lib/i18n'
import { StudentCategoryFields, type CategoryValue } from './StudentCategoryFields'
import { ReceiptPreview } from './ReceiptPreview'
import { MyHouseCard } from './MyHouseCard'
import { EMPTY_CATEGORY } from '../../../services/api/welfareApi'
import { EMPTY_RECEIPT_TEMPLATE } from '../../../services/api/feeHeadsApi'
import en from '../../../locales/en/campus.json'
import hi from '../../../locales/hi/campus.json'

const my = vi.hoisted(() => vi.fn())

vi.mock('../../../services/api/housesApi', async (orig) => {
  const actual = await orig<typeof import('../../../services/api/housesApi')>()
  return { ...actual, housesApi: { my } }
})

function Harness() {
  const [v, setV] = useState<CategoryValue>({ ...EMPTY_CATEGORY })
  return <StudentCategoryFields value={v} onChange={setV} />
}

const flat = (o: Record<string, unknown>, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? flat(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]))

describe('campus locale files', () => {
  it('have identical keys in English and Hindi, and no empty strings', () => {
    expect(flat(hi).sort()).toEqual(flat(en).sort())
    const empty = (o: Record<string, unknown>): boolean =>
      Object.values(o).some((v) => (typeof v === 'object' && v !== null ? empty(v as Record<string, unknown>) : v === ''))
    expect(empty(en)).toBe(false)
    expect(empty(hi)).toBe(false)
  })
})

describe('StudentCategoryFields', () => {
  beforeEach(async () => { await i18n.changeLanguage('en') })

  it('hides the RTE reference until RTE is chosen, then requires it', () => {
    render(<Harness />)
    expect(screen.queryByText('RTE reference number')).toBeNull()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'rte' } })
    expect(screen.getByText('RTE reference number')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('required')
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.checked).toBe(true)
    expect(checkbox.disabled).toBe(true)
    const input = screen.getAllByRole('textbox')[0] as HTMLInputElement
    fireEvent.change(input, { target: { value: 'RTE/26/1' } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('renders Hindi labels', async () => {
    await i18n.changeLanguage('hi')
    render(<Harness />)
    expect(screen.getByText('प्रवेश श्रेणी')).toBeTruthy()
  })
})

describe('ReceiptPreview', () => {
  beforeEach(async () => { await i18n.changeLanguage('en') })

  it('shows the prefix, header lines, signatory and terms live', () => {
    render(<ReceiptPreview template={{ ...EMPTY_RECEIPT_TEMPLATE, numbering_prefix: 'gvs', header_text: 'CBSE 123\nPh 555', signatory_name: 'Dr A', signatory_title: 'Principal', terms: 'No refunds' }} />)
    expect(screen.getByTestId('receipt-preview-number').textContent).toMatch(/^GVS-\d{8}-0001$/)
    expect(screen.getByText('CBSE 123')).toBeTruthy()
    expect(screen.getByText('Dr A, Principal')).toBeTruthy()
    expect(screen.getByText('No refunds')).toBeTruthy()
  })

  it('drops the fee head row when the breakdown is off', () => {
    render(<ReceiptPreview template={{ ...EMPTY_RECEIPT_TEMPLATE, show_head_breakdown: false }} />)
    expect(screen.queryByText('Fee head')).toBeNull()
  })
})

describe('MyHouseCard', () => {
  const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>)
  beforeEach(async () => { vi.resetAllMocks(); await i18n.changeLanguage('en') })

  it('shows the house, points and rank of the chosen child', async () => {
    my.mockResolvedValue({
      leaderboard: [],
      children: [
        { student: 's1', student_name: 'A', house: { id: 'h', name: 'Red', colour: '#ff0000', motto: 'Courage', points: 12, rank: 2 }, recent_points: [{ points: 5, reason: 'Quiz', date: '2026-12-01' }] },
        { student: 's2', student_name: 'B', house: null, recent_points: [] },
      ],
    })
    wrap(<MyHouseCard studentId="s1" />)
    await waitFor(() => expect(screen.getByText('Red')).toBeTruthy())
    expect(screen.getByText(/12 points, Rank 2/)).toBeTruthy()
    expect(screen.getByText(/\+5 Quiz/)).toBeTruthy()
  })

  it('says no house is assigned, and renders nothing for an unknown child', async () => {
    my.mockResolvedValue({ leaderboard: [], children: [{ student: 's2', student_name: 'B', house: null, recent_points: [] }] })
    const { container, rerender } = wrap(<MyHouseCard studentId="s2" />)
    await waitFor(() => expect(screen.getByText('No house assigned yet')).toBeTruthy())
    rerender(<QueryClientProvider client={new QueryClient()}><MyHouseCard studentId="zzz" /></QueryClientProvider>)
    await waitFor(() => expect(container.querySelector('[data-testid="my-house-card"]')).toBeNull())
  })
})
