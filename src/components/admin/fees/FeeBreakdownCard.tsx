/**
 * FeeBreakdownCard Component
 * Displays comprehensive fee breakdown with auto-calculated totals
 * Shows base amount, discounts, late fees, and final amount
 */

import { intlLocale } from '@/lib/locale'
import { IndianRupee, Tag, Clock } from 'lucide-react'
import type { StudentFeeListItem } from '../../../types/fees.types'
import { formatMoney } from '@/lib/format'

interface FeeBreakdownCardProps {
  studentFee: StudentFeeListItem
  className?: string
}

export function FeeBreakdownCard({ studentFee, className = '' }: FeeBreakdownCardProps) {
  const hasDiscount = studentFee.discount_amount > 0
  const hasLateFee = studentFee.late_fee_amount > 0
  // final_amount excludes the late fee; the total payable includes it.
  const totalPayable = studentFee.final_amount + studentFee.late_fee_amount

  return (
    <div className={`bg-white border border-border rounded-xl p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{studentFee.fee_name}</h3>
          <p className="text-sm text-muted-foreground">{studentFee.category_name}</p>
        </div>
        <span
          className={`px-3 py-1 text-xs font-medium rounded-full ${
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

      {/* Student Info */}
      <div className="mb-6 p-4 bg-muted/30 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">{studentFee.student_name}</p>
            <p className="text-sm text-muted-foreground">
              {studentFee.student_admission_number}
              {studentFee.student_grade && ` | Grade ${studentFee.student_grade}`}
              {studentFee.student_section && `-${studentFee.student_section}`}
            </p>
          </div>
        </div>
      </div>

      {/* Fee Breakdown */}
      <div className="space-y-3">
        {/* Base Amount */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Base Amount</span>
          </div>
          <span className="text-sm font-semibold text-foreground">
            {formatMoney(studentFee.base_amount)}
          </span>
        </div>

        {/* Discount */}
        {hasDiscount && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-600">Discount</span>
            </div>
            <span className="text-sm font-semibold text-green-600">
              -{formatMoney(studentFee.discount_amount)}
            </span>
          </div>
        )}

        {/* Late Fee */}
        {hasLateFee && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-600" />
              <span className="text-sm font-medium text-red-600">Late Fee</span>
            </div>
            <span className="text-sm font-semibold text-red-600">
              +{formatMoney(studentFee.late_fee_amount)}
            </span>
          </div>
        )}

        <div className="border-t border-border my-2" />

        {/* Final Amount */}
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold text-foreground">Total Amount</span>
          <span className="text-xl font-bold text-foreground">
            {formatMoney(totalPayable)}
          </span>
        </div>

        {/* Paid Amount */}
        {(studentFee.paid_amount > 0 || hasLateFee) && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-green-600">Paid</span>
              <span className="text-sm font-semibold text-green-600">
                {formatMoney(studentFee.paid_amount)}
              </span>
            </div>

            <div className="border-t border-border my-2" />

            {/* Balance Due */}
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-foreground">Balance Due</span>
              <span className="text-xl font-bold text-red-600">
                {formatMoney(studentFee.balance_due)}
              </span>
            </div>
          </>
        )}

        {/* Payment Progress Bar */}
        {studentFee.paid_amount > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Payment Progress</span>
              <span>
                {((studentFee.paid_amount / (totalPayable || 1)) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-300"
                style={{
                  width: `${Math.min((studentFee.paid_amount / (totalPayable || 1)) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Due Date & Overdue Warning */}
      <div className="mt-6 pt-4 border-t border-border">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Due Date</span>
          <span className={studentFee.is_overdue ? 'font-medium text-red-600' : 'text-foreground'}>
            {new Date(studentFee.due_date).toLocaleDateString(intlLocale(), {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>
        {studentFee.is_overdue && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-xs text-red-700 font-medium">
              Overdue by {studentFee.days_overdue} day{studentFee.days_overdue !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>

      {/* Period */}
      {studentFee.period_start && studentFee.period_end && (
        <div className="mt-3 text-xs text-muted-foreground">
          Period: {new Date(studentFee.period_start).toLocaleDateString(intlLocale(), { month: 'short', year: 'numeric' })} -{' '}
          {new Date(studentFee.period_end).toLocaleDateString(intlLocale(), { month: 'short', year: 'numeric' })}
        </div>
      )}
    </div>
  )
}
