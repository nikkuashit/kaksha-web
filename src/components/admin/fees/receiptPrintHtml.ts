import { formatMoney } from '@/lib/format'
import { intlLocale } from '@/lib/locale'
import type { PaymentReceipt } from '../../../types/fees.types'
import { escapeHtml as esc } from '../../../lib/html'

/**
 * Printable receipt document. Every receipt value is escaped (student names,
 * transaction ids etc. are user-controlled) and the QR is inlined as SVG markup
 * (an <svg> string is not a valid <img src>).
 */
export function buildReceiptPrintHtml(receipt: PaymentReceipt, qrSvgMarkup: string): string {
  const date = new Date(receipt.payment_date).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
  const klass = `Grade ${receipt.student.grade ?? ''}${receipt.student.section ? `-${receipt.student.section}` : ''}`
  const row = (label: string, value: unknown, cls = 'row') =>
    `<div class="${cls}"><span class="label">${esc(label)}:</span><span>${esc(value)}</span></div>`
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Receipt - ${esc(receipt.receipt_number)}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
      .header { text-align: center; margin-bottom: 30px; }
      .receipt-number { font-size: 24px; font-weight: bold; margin: 10px 0; }
      .section { margin: 20px 0; }
      .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
      .label { font-weight: 600; }
      .total { font-size: 18px; font-weight: bold; margin-top: 20px; padding-top: 20px; border-top: 2px solid #000; }
      .qr-container { text-align: center; margin: 30px 0; }
      @media print { button { display: none; } }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>Fee Payment Receipt</h1>
      <div class="receipt-number">${esc(receipt.receipt_number)}</div>
      <div>${esc(date)}</div>
    </div>
    <div class="section">
      <h3>Student Details</h3>
      ${row('Name', receipt.student.name)}
      ${row('Admission No', receipt.student.admission_number)}
      ${row('Class', klass)}
    </div>
    <div class="section">
      <h3>Fee Details</h3>
      ${row('Fee Name', receipt.fee_details.name)}
      ${row('Category', receipt.fee_details.category)}
      ${row('Period', receipt.fee_details.period)}
      ${row('Base Amount', `${formatMoney(receipt.fee_details.base_amount)}`)}
      ${receipt.fee_details.discount !== '0.00' ? row('Discount', `-${formatMoney(receipt.fee_details.discount)}`) : ''}
      ${receipt.fee_details.late_fee !== '0.00' ? row('Late Fee', `+${formatMoney(receipt.fee_details.late_fee)}`) : ''}
      ${row('Total Amount', `${formatMoney(receipt.fee_details.total_amount)}`)}
    </div>
    <div class="section">
      <h3>Payment Details</h3>
      ${row('Amount Paid', `${formatMoney(receipt.payment.amount)}`)}
      ${row('Payment Method', receipt.payment.method)}
      ${receipt.payment.transaction_id ? row('Transaction ID', receipt.payment.transaction_id) : ''}
      ${row('Previous Paid', `${formatMoney(receipt.payment.previous_paid)}`)}
      ${row('Balance Due', `${formatMoney(receipt.payment.balance_due)}`, 'row total')}
    </div>
    <div class="qr-container">
      <p>Receipt reference</p>
      ${qrSvgMarkup}
    </div>
    <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee;">
      <p style="font-size: 12px; color: #666;">This is a computer-generated receipt and does not require a signature.</p>
    </div>
  </body>
</html>`
}
