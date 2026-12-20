import { useFeePayments } from '../../../hooks/useFees'
import { PdfDownloadButton } from '../../ui/PdfDownloadButton'
import { formatMoney } from '@/lib/format'

/** Recent fee payments with a per-row receipt PDF download. */
export function PaymentsPanel() {
  const { data, isLoading, isError, refetch } = useFeePayments()
  const rows = data?.results ?? []
  if (isLoading) {
    return <p className="p-4 text-sm text-muted-foreground">Loading payments...</p>
  }
  if (isError) {
    return (
      <p className="p-4 text-sm text-red-600">
        Could not load payments.{' '}
        <button type="button" className="underline" onClick={() => void refetch()}>Retry</button>
      </p>
    )
  }
  if (rows.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">No payments recorded yet.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            {['Receipt', 'Date', 'Student', 'Fee', 'Method', 'Amount', ''].map((h) => (
              <th key={h || 'actions'} className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} className="border-b border-border">
              <td className="py-3 px-4 text-sm">{p.receipt_number}</td>
              <td className="py-3 px-4 text-sm">{p.payment_date}</td>
              <td className="py-3 px-4 text-sm">{p.student_name}</td>
              <td className="py-3 px-4 text-sm">{p.fee_name}</td>
              <td className="py-3 px-4 text-sm">{p.payment_method_display}</td>
              <td className="py-3 px-4 text-sm">{formatMoney(p.amount)}</td>
              <td className="py-3 px-4 text-right">
                <PdfDownloadButton
                  path={`/fees/payments/${p.id}/receipt_pdf/`}
                  filename={`receipt_${p.receipt_number}.pdf`}
                  label="Receipt (PDF)"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
