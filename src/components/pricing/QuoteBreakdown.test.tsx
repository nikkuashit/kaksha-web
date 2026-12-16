import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import '@/lib/i18n'
import { QuoteBreakdown } from './QuoteBreakdown'
import { orgQuote, quoteFor } from './pricingTestData'
import { computeQuote, DEFAULT_MATH_CONFIG } from '../../lib/pricingMath'

describe('QuoteBreakdown', () => {
  it('shows base, GST (capped), total and a zero amount payable while billing is off', () => {
    render(<QuoteBreakdown quote={quoteFor(100)} />)
    expect(screen.getByText('Base price per student')).toBeTruthy()
    expect(screen.getByTestId('quote-subtotal').textContent).toBe('₹1,000.00')
    expect(screen.getByText('GST (18%, capped at ₹50.00)')).toBeTruthy()
    expect(screen.getByTestId('quote-total').textContent).toBe('₹1,050.00')
    expect(screen.getByTestId('quote-would-pay').textContent).toBe('₹1,050.00')
    expect(screen.getByTestId('quote-payable').textContent).toBe('₹0.00')
    expect(screen.getByRole('note').textContent).toContain('Billing is not active yet')
  })

  it('lists each module, the notification plan and overage as separate lines', () => {
    const { container } = render(<QuoteBreakdown quote={orgQuote()} />)
    const kinds = [...container.querySelectorAll('[data-line]')].map((r) => r.getAttribute('data-line'))
    expect(kinds).toEqual(['base', 'module', 'notification_tier', 'overage', 'gst'])
    expect(screen.getByText('Transport module')).toBeTruthy()
    expect(screen.getByText('Notifications: Standard')).toBeTruthy()
    expect(screen.getByText('WhatsApp messages over the allowance')).toBeTruthy()
  })

  it('exposes a table with a caption and column headers for screen readers', () => {
    render(<QuoteBreakdown quote={quoteFor(10)} />)
    const table = screen.getByRole('table', { name: 'Itemised quote' })
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
  })

  it('states when billing is active and shows the payable amount', () => {
    const q = computeQuote({ studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, billing_enforced: true } })
    render(<QuoteBreakdown quote={q} />)
    expect(screen.getByTestId('quote-payable').textContent).toBe('₹1,050.00')
    expect(screen.getByRole('note').textContent).toBe('Billing is active.')
  })

  it('explains a custom price and an ignored notification plan', () => {
    const q = computeQuote({ studentCount: 10, config: DEFAULT_MATH_CONFIG, customPricePerStudent: 7 })
    render(<QuoteBreakdown quote={q} />)
    expect(screen.getByText('Agreed price per student')).toBeTruthy()
    expect(screen.getByText(/replaces the base price/)).toBeTruthy()
  })

  it('shows the annual discount and the 12-month equivalent', () => {
    const q = computeQuote({ studentCount: 100, config: { ...DEFAULT_MATH_CONFIG, annual_discount_percent: 10 }, annual: true })
    render(<QuoteBreakdown quote={q} />)
    expect(screen.getByText('Annual plan discount (10%)')).toBeTruthy()
    expect(screen.getByText('For 12 months')).toBeTruthy()
  })
})
