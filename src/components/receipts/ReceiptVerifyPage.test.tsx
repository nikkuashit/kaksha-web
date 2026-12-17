import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import '@/lib/i18n'
import { ReceiptVerifyPage } from './ReceiptVerifyPage'

const api = vi.hoisted(() => ({ checkReceipt: vi.fn() }))
vi.mock('../../services/api/receiptVerifyApi', () => ({ checkReceipt: api.checkReceipt }))

const RECEIPT = {
  school_name: 'Sunrise Public School', receipt_number: 'RCP-20261216-0007', amount: '4500.00', date: '2026-12-16',
  student: 'Aarav K. S.', fee_type: 'Tuition', method: 'UPI',
}

describe('ReceiptVerifyPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('checks the number and code from the link, and shows a genuine receipt with its details', async () => {
    api.checkReceipt.mockResolvedValue({ state: 'valid', receipt: RECEIPT })
    render(<ReceiptVerifyPage number="RCP-20261216-0007" code="ABCDEF123456" />)
    const card = await screen.findByTestId('receipt-valid')
    expect(api.checkReceipt).toHaveBeenCalledWith('RCP-20261216-0007', 'ABCDEF123456')
    expect(within(card).getByRole('heading', { name: 'This receipt is genuine' })).toBeTruthy()
    expect(within(card).getByText('Sunrise Public School', { selector: 'dd' })).toBeTruthy()
    expect(within(card).getByText('RCP-20261216-0007')).toBeTruthy()
    expect(within(card).getByText(/₹4,500\.00/)).toBeTruthy()
    expect(within(card).getByText('Aarav K. S.')).toBeTruthy()
    expect(within(card).getByText('Tuition')).toBeTruthy()
    expect(within(card).getByText(/student's name is shortened/)).toBeTruthy()
  })

  it('says it could not verify a receipt whose number or code does not match, without hinting why', async () => {
    api.checkReceipt.mockResolvedValue({ state: 'invalid' })
    render(<ReceiptVerifyPage number="RCP-1" code="WRONG" />)
    const box = await screen.findByTestId('receipt-invalid')
    expect(within(box).getByRole('heading', { name: 'We could not verify this receipt' })).toBeTruthy()
    expect(screen.queryByTestId('receipt-valid')).toBeNull()
  })

  it('shows a plain message when the check itself fails (offline)', async () => {
    api.checkReceipt.mockResolvedValue({ state: 'error' })
    render(<ReceiptVerifyPage number="RCP-1" code="X" />)
    expect(await screen.findByTestId('receipt-error')).toBeTruthy()
    expect(screen.getByText(/check your internet connection/)).toBeTruthy()
  })

  it('shows a loading state first', () => {
    api.checkReceipt.mockReturnValue(new Promise(() => undefined))
    render(<ReceiptVerifyPage number="RCP-1" code="X" />)
    expect(screen.getByRole('status', { name: 'Checking the receipt…' })).toBeTruthy()
  })
})
