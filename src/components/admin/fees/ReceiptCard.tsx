/**
 * ReceiptCard Component
 * Payment receipt with QR code, receipt details, and action buttons
 * Actions: Print, WhatsApp, Done
 */

import { QRCodeSVG } from 'qrcode.react'
import { Printer, MessageCircle, Check, Download } from 'lucide-react'
import type { PaymentReceipt } from '../../../types/fees.types'

interface ReceiptCardProps {
  receipt: PaymentReceipt
  onPrint?: () => void
  onWhatsApp?: () => void
  onDone?: () => void
  className?: string
}

export function ReceiptCard({
  receipt,
  onPrint,
  onWhatsApp,
  onDone,
  className = '',
}: ReceiptCardProps) {
  const receiptUrl = `${window.location.origin}/receipt/${receipt.receipt_number}`

  const handleDownload = () => {
    // Create printable version
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const receiptHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${receipt.receipt_number}</title>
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
            <div class="receipt-number">${receipt.receipt_number}</div>
            <div>${new Date(receipt.payment_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>

          <div class="section">
            <h3>Student Details</h3>
            <div class="row"><span class="label">Name:</span><span>${receipt.student.name}</span></div>
            <div class="row"><span class="label">Admission No:</span><span>${receipt.student.admission_number}</span></div>
            <div class="row"><span class="label">Class:</span><span>Grade ${receipt.student.grade}${receipt.student.section ? `-${receipt.student.section}` : ''}</span></div>
          </div>

          <div class="section">
            <h3>Fee Details</h3>
            <div class="row"><span class="label">Fee Name:</span><span>${receipt.fee_details.name}</span></div>
            <div class="row"><span class="label">Category:</span><span>${receipt.fee_details.category}</span></div>
            <div class="row"><span class="label">Period:</span><span>${receipt.fee_details.period}</span></div>
            <div class="row"><span class="label">Base Amount:</span><span>₹${receipt.fee_details.base_amount}</span></div>
            ${receipt.fee_details.discount !== '0.00' ? `<div class="row"><span class="label">Discount:</span><span>-₹${receipt.fee_details.discount}</span></div>` : ''}
            ${receipt.fee_details.late_fee !== '0.00' ? `<div class="row"><span class="label">Late Fee:</span><span>+₹${receipt.fee_details.late_fee}</span></div>` : ''}
            <div class="row"><span class="label">Total Amount:</span><span>₹${receipt.fee_details.total_amount}</span></div>
          </div>

          <div class="section">
            <h3>Payment Details</h3>
            <div class="row"><span class="label">Amount Paid:</span><span>₹${receipt.payment.amount}</span></div>
            <div class="row"><span class="label">Payment Method:</span><span>${receipt.payment.method}</span></div>
            ${receipt.payment.transaction_id ? `<div class="row"><span class="label">Transaction ID:</span><span>${receipt.payment.transaction_id}</span></div>` : ''}
            <div class="row"><span class="label">Previous Paid:</span><span>₹${receipt.payment.previous_paid}</span></div>
            <div class="row total"><span class="label">Balance Due:</span><span>₹${receipt.payment.balance_due}</span></div>
          </div>

          <div class="qr-container">
            <p>Scan to verify receipt</p>
            <img src="${document.querySelector('#receipt-qr')?.querySelector('svg')?.outerHTML}" alt="QR Code" />
          </div>

          <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="font-size: 12px; color: #666;">This is a computer-generated receipt and does not require a signature.</p>
          </div>
        </body>
      </html>
    `
    printWindow.document.write(receiptHTML)
    printWindow.document.close()
  }

  const handlePrint = () => {
    handleDownload()
    onPrint?.()
  }

  const handleWhatsAppShare = () => {
    const message = `
*Fee Payment Receipt*

Receipt No: ${receipt.receipt_number}
Date: ${new Date(receipt.payment_date).toLocaleDateString('en-IN')}

*Student:* ${receipt.student.name}
*Admission No:* ${receipt.student.admission_number}
*Class:* Grade ${receipt.student.grade}${receipt.student.section ? `-${receipt.student.section}` : ''}

*Fee:* ${receipt.fee_details.name}
*Amount Paid:* ₹${receipt.payment.amount}
*Payment Method:* ${receipt.payment.method}
${receipt.payment.transaction_id ? `*Transaction ID:* ${receipt.payment.transaction_id}` : ''}
*Balance Due:* ₹${receipt.payment.balance_due}

Verify receipt: ${receiptUrl}
    `.trim()

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
    onWhatsApp?.()
  }

  return (
    <div className={`bg-white border-2 border-green-200 rounded-xl shadow-lg overflow-hidden ${className}`}>
      {/* Success Header */}
      <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4 text-white">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
            <Check className="w-6 h-6 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold">Payment Successful!</h2>
        </div>
        <p className="text-center text-green-50">
          Receipt generated on {new Date(receipt.payment_date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>
      </div>

      <div className="p-6">
        {/* QR Code */}
        <div id="receipt-qr" className="flex justify-center mb-6">
          <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
            <QRCodeSVG
              value={receiptUrl}
              size={150}
              level="H"
              includeMargin={true}
            />
          </div>
        </div>

        {/* Receipt Number */}
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground mb-1">Receipt Number</p>
          <p className="text-2xl font-bold text-foreground font-mono">{receipt.receipt_number}</p>
        </div>

        {/* Student Details */}
        <div className="mb-6 p-4 bg-muted/30 rounded-lg">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Student Details</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Name</span>
              <span className="text-sm font-medium text-foreground">{receipt.student.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Admission No.</span>
              <span className="text-sm font-medium text-foreground">{receipt.student.admission_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Class</span>
              <span className="text-sm font-medium text-foreground">
                Grade {receipt.student.grade}{receipt.student.section ? `-${receipt.student.section}` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Fee Details */}
        <div className="mb-6 p-4 bg-muted/30 rounded-lg">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Fee Details</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Fee Name</span>
              <span className="text-sm font-medium text-foreground">{receipt.fee_details.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Category</span>
              <span className="text-sm font-medium text-foreground">{receipt.fee_details.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Period</span>
              <span className="text-sm font-medium text-foreground">{receipt.fee_details.period}</span>
            </div>
            <div className="border-t border-border pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Base Amount</span>
                <span className="text-sm text-foreground">₹{receipt.fee_details.base_amount}</span>
              </div>
              {receipt.fee_details.discount !== '0.00' && (
                <div className="flex justify-between">
                  <span className="text-sm text-green-600">Discount</span>
                  <span className="text-sm text-green-600">-₹{receipt.fee_details.discount}</span>
                </div>
              )}
              {receipt.fee_details.late_fee !== '0.00' && (
                <div className="flex justify-between">
                  <span className="text-sm text-red-600">Late Fee</span>
                  <span className="text-sm text-red-600">+₹{receipt.fee_details.late_fee}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold mt-2">
                <span className="text-sm">Total Amount</span>
                <span className="text-sm">₹{receipt.fee_details.total_amount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Details */}
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <h3 className="text-sm font-semibold text-green-800 mb-3">Payment Details</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-green-700">Amount Paid</span>
              <span className="text-lg font-bold text-green-800">₹{receipt.payment.amount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-green-700">Payment Method</span>
              <span className="text-sm font-medium text-green-800">{receipt.payment.method}</span>
            </div>
            {receipt.payment.transaction_id && (
              <div className="flex justify-between">
                <span className="text-sm text-green-700">Transaction ID</span>
                <span className="text-sm font-mono text-green-800">{receipt.payment.transaction_id}</span>
              </div>
            )}
            <div className="border-t border-green-300 pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-sm text-green-700">Previous Paid</span>
                <span className="text-sm text-green-800">₹{receipt.payment.previous_paid}</span>
              </div>
              <div className="flex justify-between font-semibold mt-2">
                <span className="text-sm text-green-700">Balance Due</span>
                <span className="text-lg text-green-900">₹{receipt.payment.balance_due}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="text-center mb-6">
          <span className={`inline-block px-4 py-2 text-sm font-semibold rounded-full ${
            receipt.status === 'Paid'
              ? 'bg-green-100 text-green-700'
              : receipt.status === 'Partial'
                ? 'bg-yellow-100 text-yellow-700'
                : 'bg-blue-100 text-blue-700'
          }`}>
            Status: {receipt.status}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={handlePrint}
            className="flex flex-col items-center gap-2 px-4 py-3 bg-white border-2 border-gray-300 hover:border-gray-400 rounded-lg transition-colors group"
          >
            <Printer className="w-5 h-5 text-gray-600 group-hover:text-gray-800" />
            <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">Print</span>
          </button>

          <button
            onClick={handleWhatsAppShare}
            className="flex flex-col items-center gap-2 px-4 py-3 bg-white border-2 border-green-300 hover:border-green-400 rounded-lg transition-colors group"
          >
            <MessageCircle className="w-5 h-5 text-green-600 group-hover:text-green-700" />
            <span className="text-sm font-medium text-green-700 group-hover:text-green-800">WhatsApp</span>
          </button>

          <button
            onClick={onDone}
            className="flex flex-col items-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
          >
            <Check className="w-5 h-5 text-white" />
            <span className="text-sm font-medium text-white">Done</span>
          </button>
        </div>

        {/* Footer Note */}
        <p className="text-xs text-center text-muted-foreground mt-6">
          This is a computer-generated receipt. Scan the QR code to verify authenticity.
        </p>
      </div>
    </div>
  )
}
