/**
 * Online Payment Modal Component
 * Handles Razorpay payment integration for fee payments
 */

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CreditCard, CheckCircle2, XCircle } from 'lucide-react'
import { paymentService } from '@/services/api/paymentApi'
import type { StudentFeeDetail } from '@/types/fees.types'
import { formatINR } from '@/lib/format'

interface OnlinePaymentModalProps {
  open: boolean
  onClose: () => void
  studentFee: StudentFeeDetail
  onSuccess?: () => void
}

export function OnlinePaymentModal({
  open,
  onClose,
  studentFee,
  onSuccess,
}: OnlinePaymentModalProps) {
  const [amount, setAmount] = useState<string>(studentFee.balance_due || '0')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handlePayment = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const paymentAmount = parseFloat(amount)

      // Validate amount
      if (isNaN(paymentAmount) || paymentAmount <= 0) {
        setError('Please enter a valid amount')
        setLoading(false)
        return
      }

      const balanceDue = parseFloat(studentFee.balance_due || '0')
      if (paymentAmount > balanceDue) {
        setError(`Amount cannot exceed balance due of ₹${balanceDue}`)
        setLoading(false)
        return
      }

      // Process payment
      await paymentService.processPayment(
        studentFee.id,
        paymentAmount,
        (result) => {
          // Success callback
          setLoading(false)
          setSuccess(
            `Payment successful! Receipt Number: ${result.receipt_number}`
          )

          // Call onSuccess callback after a delay
          setTimeout(() => {
            if (onSuccess) {
              onSuccess()
            }
            handleClose()
          }, 2000)
        },
        (errorMessage) => {
          // Error callback
          setLoading(false)
          setError(errorMessage)
        },
        () => {
          // Dismiss callback
          setLoading(false)
        }
      )
    } catch (err: any) {
      setLoading(false)
      setError(err.message || 'An unexpected error occurred')
    }
  }

  const handleClose = () => {
    setAmount(studentFee.balance_due || '0')
    setError(null)
    setSuccess(null)
    setLoading(false)
    onClose()
  }

  const balanceDue = parseFloat(studentFee.balance_due || '0')
  const paidAmount = parseFloat(studentFee.paid_amount || '0')
  const totalAmount = parseFloat(studentFee.final_amount || '0')

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Pay Online - Razorpay
          </DialogTitle>
          <DialogDescription>
            Securely pay your fees using credit card, debit card, UPI, or net banking
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Fee Details */}
          <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Fee Details</h3>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="text-muted-foreground">Student:</div>
              <div className="font-medium">{studentFee.student_name}</div>

              <div className="text-muted-foreground">Fee Type:</div>
              <div className="font-medium">{studentFee.fee_type_name}</div>

              <div className="text-muted-foreground">Grade:</div>
              <div className="font-medium">{studentFee.grade_name}</div>

              <div className="text-muted-foreground">Academic Year:</div>
              <div className="font-medium">{studentFee.academic_year_name}</div>
            </div>

            <div className="border-t pt-3 mt-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">Total Amount:</div>
                <div className="font-semibold">{formatINR(totalAmount, { decimals: true })}</div>

                <div className="text-muted-foreground">Paid Amount:</div>
                <div className="font-semibold text-green-600">{formatINR(paidAmount, { decimals: true })}</div>

                <div className="text-muted-foreground">Balance Due:</div>
                <div className="font-semibold text-orange-600">{formatINR(balanceDue, { decimals: true })}</div>
              </div>
            </div>
          </div>

          {/* Payment Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="amount">Payment Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              max={balanceDue}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading || !!success}
              placeholder="Enter amount to pay"
            />
            <p className="text-xs text-muted-foreground">
              Maximum: {formatINR(balanceDue, { decimals: true })}
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Alert */}
          {success && (
            <Alert className="border-green-200 bg-green-50 text-green-900">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              disabled={loading || !!success || balanceDue <= 0}
              className="flex-1"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Pay {formatINR(parseFloat(amount || '0'), { decimals: true })}
                </>
              )}
            </Button>
          </div>

          {/* Razorpay Branding */}
          <div className="text-center text-xs text-muted-foreground">
            <p>Secured by Razorpay</p>
            <p className="mt-1">Your payment information is encrypted and secure</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
