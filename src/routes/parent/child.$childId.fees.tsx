import { createFileRoute } from '@tanstack/react-router'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { useChildFees } from '../../hooks/useParentDashboard'
import { formatINR } from '@/lib/format'

export const Route = createFileRoute('/parent/child/$childId/fees')({
  component: ChildFees,
})

function ChildFees() {
  const { childId } = Route.useParams()
  const { data, isLoading, isError, refetch } = useChildFees(childId)
  return (
    <ChildSubPage childId={childId} title="Fees" isLoading={isLoading} isError={isError} onRetry={refetch}>
      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ['Total fees', formatINR(data.summary.total_fees)],
              ['Paid', formatINR(data.summary.total_paid)],
              ['Pending', formatINR(data.summary.total_pending)],
              ['Paid so far', `${data.summary.payment_percentage}%`],
            ].map(([label, value]) => (
              <Card key={label}>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{value}</div>
                  <div className="text-sm text-muted-foreground">{label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
          {data.message && <p className="text-sm text-muted-foreground">{data.message}</p>}
          <Card>
            <CardHeader><CardTitle>Fee breakdown</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              {data.fee_breakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">No fees assigned.</p>
              ) : (
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      {['Fee', 'Due date', 'Amount', 'Late fee', 'Paid', 'Balance', 'Status'].map((h) => (
                        <th key={h} className="border p-2 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.fee_breakdown.map((f) => (
                      <tr key={f.id}>
                        <td className="border p-2">{f.fee_type}</td>
                        <td className="border p-2">{f.due_date ?? '-'}</td>
                        <td className="border p-2">{formatINR(f.amount_due)}</td>
                        <td className="border p-2">{formatINR(f.late_fee_amount ?? 0)}</td>
                        <td className="border p-2">{formatINR(f.amount_paid)}</td>
                        <td className="border p-2">{formatINR(f.balance)}</td>
                        <td className="border p-2 capitalize">{f.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent payments</CardTitle></CardHeader>
            <CardContent>
              {data.recent_payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payments yet.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.recent_payments.map((p) => (
                    <li key={p.id} className="flex justify-between py-2">
                      <span>{p.payment_date} - {p.receipt_number}</span>
                      <span>{formatINR(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </ChildSubPage>
  )
}
