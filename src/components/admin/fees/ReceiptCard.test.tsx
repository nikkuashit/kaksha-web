import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ReceiptCard } from './ReceiptCard'
import { buildReceiptPrintHtml } from './receiptPrintHtml'
import type { PaymentReceipt } from '../../../types/fees.types'

const evil = '<img src=x onerror=alert(1)>'
const receipt: PaymentReceipt = {
  receipt_number: 'RC-<b>1</b>',
  payment_date: '2026-12-01',
  student: { name: evil, admission_number: '"><script>x()</script>', grade: 5, section: 'A' },
  fee_details: { name: evil, category: 'Tuition', period: 'Q1', base_amount: '100.00', discount: '0.00', late_fee: '0.00', total_amount: '100.00' },
  payment: { amount: '100.00', method: 'cash', transaction_id: evil, previous_paid: '0.00', balance_due: '0.00' },
  status: 'Paid',
}

afterEach(() => vi.restoreAllMocks())

function fakeWindow(readyState = 'loading') {
  const listeners: Record<string, () => void> = {}
  const win = {
    document: { write: vi.fn(), close: vi.fn(), readyState },
    focus: vi.fn(),
    print: vi.fn(),
    addEventListener: (ev: string, cb: () => void) => { listeners[ev] = cb },
  }
  return { win, listeners }
}

describe('ReceiptCard print window', () => {
  it('escapes every interpolated value', () => {
    const html = buildReceiptPrintHtml(receipt, '<svg></svg>')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<script>x()')
    expect(html).not.toContain('<b>1</b>')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;script&gt;x()&lt;/script&gt;')
  })

  it('inlines the QR svg (not as <img src=svg-markup>) and prints once loaded', () => {
    const { win, listeners } = fakeWindow()
    vi.spyOn(window, 'open').mockReturnValue(win as unknown as Window)
    render(<ReceiptCard receipt={receipt} />)
    fireEvent.click(screen.getByText('Print'))
    const html = win.document.write.mock.calls[0][0] as string
    expect(html).toMatch(/<svg[\s>]/)
    expect(html).not.toMatch(/<img[^>]*src="<svg/)
    expect(win.print).not.toHaveBeenCalled() // waits for load
    listeners.load()
    listeners.load()
    expect(win.print).toHaveBeenCalledTimes(1)
  })

  it('prints immediately when the document is already complete', () => {
    const { win } = fakeWindow('complete')
    vi.spyOn(window, 'open').mockReturnValue(win as unknown as Window)
    render(<ReceiptCard receipt={receipt} />)
    fireEvent.click(screen.getByText('Print'))
    expect(win.print).toHaveBeenCalledTimes(1)
  })

  it('does not share a dead /receipt/ link', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render(<ReceiptCard receipt={receipt} />)
    fireEvent.click(screen.getByText('WhatsApp'))
    const url = decodeURIComponent(String(open.mock.calls[0][0]))
    expect(url).not.toContain('/receipt/')
    expect(url).not.toContain('Verify receipt')
  })
})
