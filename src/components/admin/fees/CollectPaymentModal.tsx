/**
 * CollectPaymentModal Component
 * Modal for collecting fee payments from students
 */

import { schoolTodayIso } from '@/lib/locale'
import { useState, useEffect } from 'react'
import { X, Loader2, IndianRupee, Calendar, CreditCard, Receipt } from 'lucide-react'
import { toast } from 'sonner'
import type { StudentFeeListItem, CollectPaymentData, PaymentMethod } from '../../../types/fees.types'
import { formatMoney } from '@/lib/format'

interface CollectPaymentModalProps {
  isOpen: boolean
  onClose: () => void
  onCollect: (data: CollectPaymentData) => Promise<void>
  studentFee: StudentFeeListItem | null
  isLoading?: boolean
}

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string; icon?: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'online', label: 'Online Payment' },
]

export function CollectPaymentModal({
  isOpen,
  onClose,
  onCollect,
  studentFee,
  isLoading = false,
}: CollectPaymentModalProps) {
  const [formData, setFormData] = useState<CollectPaymentData>({
    student_fee_id: '',
    amount: 0,
    payment_method: 'cash',
    payment_date: schoolTodayIso(),
    transaction_id: '',
    cheque_number: '',
    cheque_date: '',
    bank_name: '',
    remarks: '',
  })
  const [isCollecting, setIsCollecting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (studentFee) {
      setFormData({
        student_fee_id: studentFee.id,
        amount: studentFee.balance_due,
        payment_method: 'cash',
        payment_date: schoolTodayIso(),
        transaction_id: '',
        cheque_number: '',
        cheque_date: '',
        bank_name: '',
        remarks: '',
      })
    }
    setErrors({})
  }, [studentFee, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (formData.amount <= 0) {
      newErrors.amount = 'Amount must be greater than 0'
    }
    if (studentFee && formData.amount > studentFee.balance_due) {
      newErrors.amount = `Amount cannot exceed balance due (${formatMoney(studentFee.balance_due)})`
    }
    if (!formData.payment_date) {
      newErrors.payment_date = 'Payment date is required'
    }
    if (formData.payment_method === 'cheque') {
      if (!formData.cheque_number) {
        newErrors.cheque_number = 'Cheque number is required'
      }
      if (!formData.bank_name) {
        newErrors.bank_name = 'Bank name is required'
      }
    }
    if (['upi', 'bank_transfer', 'online'].includes(formData.payment_method)) {
      if (!formData.transaction_id) {
        newErrors.transaction_id = 'Transaction ID is required'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsCollecting(true)
    try {
      await onCollect(formData)
      toast.success('Payment collected successfully')
      onClose()
    } catch (error) {
      console.error('Failed to collect payment:', error)
      toast.error('Failed to collect payment')
    } finally {
      setIsCollecting(false)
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

  const setFullPayment = () => {
    if (studentFee) {
      setFormData((prev) => ({ ...prev, amount: studentFee.balance_due }))
    }
  }

  if (!isOpen || !studentFee) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Receipt className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Collect Payment</h2>
              <p className="text-sm text-muted-foreground">{studentFee.student_name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Fee Summary */}
        <div className="px-6 py-4 bg-muted/30 border-b border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">{studentFee.fee_name}</span>
            <span
              className={`px-2 py-0.5 text-xs font-medium rounded ${
                studentFee.status === 'paid'
                  ? 'bg-green-100 text-green-700'
                  : studentFee.status === 'partial'
                    ? 'bg-yellow-100 text-yellow-700'
                    : studentFee.status === 'overdue'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-700'
              }`}
            >
              {studentFee.status_display}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Total Amount</span>
              <p className="font-semibold">{formatMoney(studentFee.final_amount)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Paid</span>
              <p className="font-semibold text-green-600">{formatMoney(studentFee.paid_amount)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Balance Due</span>
              <p className="font-semibold text-red-600">{formatMoney(studentFee.balance_due)}</p>
            </div>
          </div>
          {studentFee.is_overdue && (
            <p className="text-xs text-red-500 mt-2">
              Overdue by {studentFee.days_overdue} days
            </p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90dvh-280px)]">
          <div className="space-y-4">
            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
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
                    disabled={isLoading}
                    min="0"
                    max={studentFee.balance_due}
                    step="0.01"
                    className={`w-full pl-9 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                      errors.amount ? 'border-red-500' : 'border-border'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={setFullPayment}
                  className="px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary/5 transition-colors"
                >
                  Full Payment
                </button>
              </div>
              {errors.amount && (
                <p className="text-sm text-red-500 mt-1">{errors.amount}</p>
              )}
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
                    className={`flex items-center justify-center gap-2 px-3 py-2 border rounded-lg cursor-pointer transition-colors ${
                      formData.payment_method === method.value
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={method.value}
                      checked={formData.payment_method === method.value}
                      onChange={handleChange}
                      disabled={isLoading}
                      className="sr-only"
                    />
                    <CreditCard className="w-4 h-4" />
                    <span className="text-sm font-medium">{method.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Payment Date */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Payment Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="date"
                  name="payment_date"
                  value={formData.payment_date}
                  onChange={handleChange}
                  disabled={isLoading}
                  max={schoolTodayIso()}
                  className={`w-full pl-9 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.payment_date ? 'border-red-500' : 'border-border'
                  }`}
                />
              </div>
              {errors.payment_date && (
                <p className="text-sm text-red-500 mt-1">{errors.payment_date}</p>
              )}
            </div>

            {/* Transaction ID - for UPI, Bank Transfer, Online */}
            {['upi', 'bank_transfer', 'online'].includes(formData.payment_method) && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Transaction ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="transaction_id"
                  value={formData.transaction_id}
                  onChange={handleChange}
                  disabled={isLoading}
                  placeholder="Enter transaction reference number"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.transaction_id ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.transaction_id && (
                  <p className="text-sm text-red-500 mt-1">{errors.transaction_id}</p>
                )}
              </div>
            )}

            {/* Cheque Details */}
            {formData.payment_method === 'cheque' && (
              <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                <h4 className="font-medium text-foreground">Cheque Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Cheque Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="cheque_number"
                      value={formData.cheque_number}
                      onChange={handleChange}
                      disabled={isLoading}
                      placeholder="e.g., 123456"
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                        errors.cheque_number ? 'border-red-500' : 'border-border'
                      }`}
                    />
                    {errors.cheque_number && (
                      <p className="text-sm text-red-500 mt-1">{errors.cheque_number}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Cheque Date
                    </label>
                    <input
                      type="date"
                      name="cheque_date"
                      value={formData.cheque_date}
                      onChange={handleChange}
                      disabled={isLoading}
                      className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Bank Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="bank_name"
                    value={formData.bank_name}
                    onChange={handleChange}
                    disabled={isLoading}
                    placeholder="e.g., State Bank of India"
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                      errors.bank_name ? 'border-red-500' : 'border-border'
                    }`}
                  />
                  {errors.bank_name && (
                    <p className="text-sm text-red-500 mt-1">{errors.bank_name}</p>
                  )}
                </div>
              </div>
            )}

            {/* Remarks */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Remarks (Optional)
              </label>
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                disabled={isLoading}
                rows={2}
                placeholder="Any additional notes..."
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>
          </div>

          {/* Summary */}
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium text-green-800">Amount to Collect</span>
              <span className="text-xl font-bold text-green-700">
                {formatMoney(formData.amount)}
              </span>
            </div>
            {formData.amount < studentFee.balance_due && (
              <p className="text-sm text-green-600 mt-1">
                Remaining balance after payment: {formatMoney(studentFee.balance_due - formData.amount)}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isCollecting}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCollecting || isLoading}
              className="flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {isCollecting && <Loader2 className="w-4 h-4 animate-spin" />}
              Collect Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
