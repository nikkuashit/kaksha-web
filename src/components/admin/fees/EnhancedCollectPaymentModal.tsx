/**
 * EnhancedCollectPaymentModal Component
 * BMAD UX-compliant fee collection with:
 * - Fee breakdown auto-calculated
 * - Slide-to-confirm gesture
 * - Confetti animation on success
 * - Receipt with QR code
 * - Print/WhatsApp/Done actions
 * Target: Cash to receipt in 30 seconds
 */

import { useState, useEffect } from 'react'
import { X, Loader2, IndianRupee, Calendar, CreditCard, Search, QrCode } from 'lucide-react'
import { toast } from 'sonner'
import { SlideToConfirm } from '../../ui/SlideToConfirm'
import { FeeBreakdownCard } from './FeeBreakdownCard'
import { ReceiptCard } from './ReceiptCard'
import { triggerConfetti } from './ConfettiCelebration'
import type { StudentFeeListItem, CollectPaymentData, PaymentMethod, PaymentReceipt } from '../../../types/fees.types'
import { formatINR } from '@/lib/format'

interface EnhancedCollectPaymentModalProps {
  isOpen: boolean
  onClose: () => void
  onCollect: (data: CollectPaymentData) => Promise<PaymentReceipt>
  studentFee: StudentFeeListItem | null
  isLoading?: boolean
  enableQRScanner?: boolean
  onScanQR?: () => void
}

type Step = 'breakdown' | 'payment' | 'confirm' | 'receipt'

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
]

export function EnhancedCollectPaymentModal({
  isOpen,
  onClose,
  onCollect,
  studentFee,
  isLoading = false,
  enableQRScanner = false,
  onScanQR,
}: EnhancedCollectPaymentModalProps) {
  const [step, setStep] = useState<Step>('breakdown')
  const [formData, setFormData] = useState<CollectPaymentData>({
    student_fee_id: '',
    amount: 0,
    payment_method: 'cash',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_id: '',
    cheque_number: '',
    cheque_date: '',
    bank_name: '',
    remarks: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (studentFee && isOpen) {
      setFormData({
        student_fee_id: studentFee.id,
        amount: studentFee.balance_due,
        payment_method: 'cash',
        payment_date: new Date().toISOString().split('T')[0],
        transaction_id: '',
        cheque_number: '',
        cheque_date: '',
        bank_name: '',
        remarks: '',
      })
      setStep('breakdown')
      setErrors({})
      setReceipt(null)
    }
  }, [studentFee, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (formData.amount <= 0) {
      newErrors.amount = 'Amount must be greater than 0'
    }
    if (studentFee && formData.amount > studentFee.balance_due) {
      newErrors.amount = `Amount cannot exceed balance due`
    }
    if (!formData.payment_date) {
      newErrors.payment_date = 'Payment date is required'
    }
    if (formData.payment_method === 'cheque') {
      if (!formData.cheque_number) newErrors.cheque_number = 'Required'
      if (!formData.bank_name) newErrors.bank_name = 'Required'
    }
    if (['upi', 'bank_transfer'].includes(formData.payment_method)) {
      if (!formData.transaction_id) newErrors.transaction_id = 'Required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (step === 'breakdown') {
      setStep('payment')
    } else if (step === 'payment') {
      if (validate()) {
        setStep('confirm')
      }
    }
  }

  const handleBack = () => {
    if (step === 'payment') {
      setStep('breakdown')
    } else if (step === 'confirm') {
      setStep('payment')
    }
  }

  const handleConfirm = async () => {
    setIsProcessing(true)
    try {
      const receiptData = await onCollect(formData)
      setReceipt(receiptData)
      setStep('receipt')

      // Trigger confetti celebration
      setTimeout(() => {
        triggerConfetti({ duration: 2500, particleCount: 150 })
      }, 100)

      toast.success('Payment collected successfully!')
    } catch (error) {
      console.error('Failed to collect payment:', error)
      toast.error('Failed to collect payment')
      setStep('payment')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleDone = () => {
    onClose()
    setStep('breakdown')
    setReceipt(null)
  }

  if (!isOpen || !studentFee) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CreditCard className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {step === 'receipt' ? 'Payment Receipt' : 'Collect Fee Payment'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {step === 'breakdown' && 'Review fee breakdown'}
                {step === 'payment' && 'Enter payment details'}
                {step === 'confirm' && 'Confirm payment'}
                {step === 'receipt' && 'Payment successful'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Indicator */}
        {step !== 'receipt' && (
          <div className="px-6 py-3 bg-muted/30">
            <div className="flex items-center justify-between max-w-md mx-auto">
              <div className={`flex items-center gap-2 ${step === 'breakdown' ? 'text-green-600' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step === 'breakdown' ? 'bg-green-600 text-white' : 'bg-gray-300 text-gray-600'
                }`}>1</div>
                <span className="text-sm font-medium hidden sm:inline">Breakdown</span>
              </div>
              <div className="flex-1 h-0.5 bg-gray-300 mx-2" />
              <div className={`flex items-center gap-2 ${step === 'payment' || step === 'confirm' ? 'text-green-600' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step === 'payment' || step === 'confirm' ? 'bg-green-600 text-white' : 'bg-gray-300 text-gray-600'
                }`}>2</div>
                <span className="text-sm font-medium hidden sm:inline">Payment</span>
              </div>
              <div className="flex-1 h-0.5 bg-gray-300 mx-2" />
              <div className={`flex items-center gap-2 ${step === 'confirm' ? 'text-green-600' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step === 'confirm' ? 'bg-green-600 text-white' : 'bg-gray-300 text-gray-600'
                }`}>3</div>
                <span className="text-sm font-medium hidden sm:inline">Confirm</span>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Breakdown */}
          {step === 'breakdown' && (
            <div className="space-y-4">
              <FeeBreakdownCard studentFee={studentFee} />

              {enableQRScanner && (
                <button
                  onClick={onScanQR}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 hover:border-green-500 rounded-lg transition-colors"
                >
                  <QrCode className="w-5 h-5" />
                  <span className="font-medium">Scan Student QR Code</span>
                </button>
              )}
            </div>
          )}

          {/* Step 2: Payment Details */}
          {step === 'payment' && (
            <div className="space-y-4">
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Payment Amount <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="number"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      min="0"
                      max={studentFee.balance_due}
                      step="0.01"
                      className={`w-full pl-9 pr-3 py-3 border rounded-lg text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${
                        errors.amount ? 'border-red-500' : 'border-border'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, amount: studentFee.balance_due }))}
                    className="px-4 py-3 text-sm font-medium text-green-600 border border-green-600 rounded-lg hover:bg-green-50 transition-colors"
                  >
                    Full
                  </button>
                </div>
                {errors.amount && <p className="text-sm text-red-500 mt-1">{errors.amount}</p>}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHOD_OPTIONS.map((method) => (
                    <label
                      key={method.value}
                      className={`flex items-center justify-center px-3 py-3 border-2 rounded-lg cursor-pointer transition-all ${
                        formData.payment_method === method.value
                          ? 'border-green-500 bg-green-50 text-green-700 font-medium'
                          : 'border-gray-300 hover:border-green-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={method.value}
                        checked={formData.payment_method === method.value}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      <span className="text-sm">{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Payment Date */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Payment Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="date"
                    name="payment_date"
                    value={formData.payment_date}
                    onChange={handleChange}
                    max={new Date().toISOString().split('T')[0]}
                    className={`w-full pl-9 pr-3 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${
                      errors.payment_date ? 'border-red-500' : 'border-border'
                    }`}
                  />
                </div>
              </div>

              {/* Transaction ID for digital payments */}
              {['upi', 'bank_transfer'].includes(formData.payment_method) && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Transaction ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="transaction_id"
                    value={formData.transaction_id}
                    onChange={handleChange}
                    placeholder="Enter transaction reference"
                    className={`w-full px-3 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${
                      errors.transaction_id ? 'border-red-500' : 'border-border'
                    }`}
                  />
                </div>
              )}

              {/* Cheque Details */}
              {formData.payment_method === 'cheque' && (
                <div className="p-4 bg-muted/30 rounded-lg space-y-3">
                  <h4 className="font-medium text-foreground">Cheque Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Cheque No. <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="cheque_number"
                        value={formData.cheque_number}
                        onChange={handleChange}
                        className={`w-full px-3 py-2 border rounded-lg ${
                          errors.cheque_number ? 'border-red-500' : 'border-border'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Bank Name <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        name="bank_name"
                        value={formData.bank_name}
                        onChange={handleChange}
                        className={`w-full px-3 py-2 border rounded-lg ${
                          errors.bank_name ? 'border-red-500' : 'border-border'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Remarks (Optional)
                </label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Any additional notes..."
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 resize-none"
                />
              </div>
            </div>
          )}

          {/* Step 3: Confirm with Slide */}
          {step === 'confirm' && (
            <div className="space-y-6">
              <div className="p-6 bg-green-50 border-2 border-green-200 rounded-xl">
                <h3 className="text-lg font-semibold text-green-900 mb-4">Payment Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-green-700">Student</span>
                    <span className="font-medium text-green-900">{studentFee.student_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Fee</span>
                    <span className="font-medium text-green-900">{studentFee.fee_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Payment Method</span>
                    <span className="font-medium text-green-900 capitalize">{formData.payment_method}</span>
                  </div>
                  <div className="border-t-2 border-green-300 my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-green-700">Amount to Collect</span>
                    <span className="text-2xl font-bold text-green-900">{formatINR(formData.amount)}</span>
                  </div>
                </div>
              </div>

              <SlideToConfirm
                onConfirm={handleConfirm}
                disabled={isProcessing}
                label="Slide to Collect Payment"
                completedLabel="Processing Payment..."
              />

              {isProcessing && (
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-green-600" />
                  <p className="text-sm text-muted-foreground mt-2">Processing payment...</p>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Receipt */}
          {step === 'receipt' && receipt && (
            <ReceiptCard
              receipt={receipt}
              onDone={handleDone}
            />
          )}
        </div>

        {/* Footer Actions */}
        {step !== 'receipt' && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-border">
            <button
              onClick={step === 'breakdown' ? onClose : handleBack}
              disabled={isProcessing}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              {step === 'breakdown' ? 'Cancel' : 'Back'}
            </button>
            {step !== 'confirm' && (
              <button
                onClick={handleNext}
                disabled={isLoading || isProcessing}
                className="px-6 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {step === 'breakdown' ? 'Proceed to Payment' : 'Review & Confirm'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
