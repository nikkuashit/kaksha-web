/**
 * StudentFeeDiscountsModal
 * Apply / remove discounts on one student fee. Shows only discounts that are
 * currently valid and applicable; the API stays the authority and its
 * validation errors (non-combinable, dates, locked after payment) are shown
 * as readable messages. Actions are hidden once any payment exists.
 */
import { useState } from 'react'
import { X, Loader2, Tag } from 'lucide-react'
import { useApplyDiscount, useFeeDiscounts, useRemoveDiscount, useStudentFee } from '../../../hooks/useFees'
import type { FeeDiscountListItem, StudentFeeListItem } from '../../../types/fees.types'
import { formatMoney } from '@/lib/format'

interface Props {
  isOpen: boolean
  onClose: () => void
  studentFee: StudentFeeListItem | null
}

/** Turn an axios/DRF error into one readable sentence. */
export function discountErrorMessage(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (typeof data === 'string') {return data}
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    const first = d.error ?? d.detail ?? Object.values(d)[0]
    if (Array.isArray(first)) {return first.join(' ')}
    if (typeof first === 'string') {return first}
  }
  return 'Could not update the discount. Please try again.'
}

export function isApplicable(d: FeeDiscountListItem, fee: StudentFeeListItem): boolean {
  if (!d.is_active || !d.is_currently_valid) {return false}
  const cats = (d as { applicable_categories_info?: { name: string }[] }).applicable_categories_info ?? []
  return cats.length === 0 || cats.some((c) => c.name === fee.category_name)
}

export function StudentFeeDiscountsModal({ isOpen, onClose, studentFee }: Props) {
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string | null>(null)
  const feeId = studentFee?.id ?? ''
  const { data: detail } = useStudentFee(isOpen ? feeId : '')
  const { data: discounts = [] } = useFeeDiscounts()
  const apply = useApplyDiscount()
  const remove = useRemoveDiscount()

  if (!isOpen || !studentFee) {return null}

  const locked = studentFee.paid_amount > 0
  const appliedIds = detail?.discounts_applied ?? []
  const applied = discounts.filter((d) => appliedIds.includes(d.id))
  const options = discounts.filter((d) => !appliedIds.includes(d.id) && isApplicable(d, studentFee))
  const busy = apply.isPending || remove.isPending

  const run = async (fn: () => Promise<unknown>) => {
    setError(null)
    try {
      await fn()
      setSelected('')
    } catch (e) {
      setError(discountErrorMessage(e))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div role="dialog" aria-label="Fee discounts" className="bg-white rounded-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold">Discounts</h3>
            <p className="text-sm text-muted-foreground">
              {studentFee.student_name} - {studentFee.fee_name} ({formatMoney(studentFee.base_amount)})
            </p>
          </div>
          <button onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></button>
        </div>

        {error && <div role="alert" className="p-3 text-sm text-red-700 bg-red-50 rounded-lg">{error}</div>}

        <div>
          <h4 className="text-sm font-medium mb-2">Applied</h4>
          {applied.length === 0 ? (
            <p className="text-sm text-muted-foreground">No discounts applied.</p>
          ) : (
            <ul className="space-y-2">
              {applied.map((d) => (
                <li key={d.id} className="flex items-center justify-between text-sm border rounded-lg p-2 bg-card">
                  <span className="flex items-center gap-2"><Tag className="w-4 h-4" />{d.name}</span>
                  {!locked && (
                    <button
                      disabled={busy}
                      onClick={() => run(() => remove.mutateAsync({ studentFeeId: feeId, discountId: d.id }))}
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {locked ? (
          <p className="text-sm text-muted-foreground">
            Discounts cannot be changed once payment has started on this fee.
          </p>
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="discount-picker">Apply a discount</label>
            <select
              id="discount-picker"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg"
            >
              <option value="">Select a discount</option>
              {options.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.discount_type === 'percentage' ? `${d.value}%` : formatMoney(d.value)})
                  {d.is_combinable ? '' : ' - cannot be combined'}
                </option>
              ))}
            </select>
            {options.length === 0 && (
              <p className="text-xs text-muted-foreground">No currently valid discounts apply to this fee.</p>
            )}
            <button
              disabled={!selected || busy}
              onClick={() => run(() => apply.mutateAsync({ studentFeeId: feeId, discountId: selected }))}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-lg disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Apply discount
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
