/** "Who may collect this child": for gate staff. Ordered by call priority. */
import { Phone, ShieldAlert } from 'lucide-react'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { ListSkeleton } from '@/components/ui/loading-skeleton'
import { usePickupSummary } from '@/hooks/useGuardians'

export function PickupSummaryCard({ studentId }: { studentId: string }) {
  const { data, isLoading, isError, refetch } = usePickupSummary(studentId)

  return (
    <section className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-4" aria-label="Pickup summary">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Who may collect this child</h2>
        <p className="text-sm text-muted-foreground">Authorised people in call order. Ended relationships are not listed.</p>
      </div>
      {isLoading && <ListSkeleton items={3} />}
      {isError && <ErrorState title="Could not load the pickup list" onRetry={() => refetch()} />}
      {data && data.authorised.length === 0 && (
        <EmptyState title="Nobody is authorised for pickup" description="Ask the school office to mark who may collect this child." />
      )}
      {data && data.authorised.length > 0 && (
        <ol className="space-y-3">
          {data.authorised.map((p, i) => (
            <li key={p.guardian_id} className="rounded-md border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-foreground">
                  {i + 1}. {p.name} <span className="text-sm text-muted-foreground capitalize">({p.relation})</span>
                </p>
                <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1 text-sm text-primary">
                  <Phone className="w-4 h-4" aria-hidden="true" /> {p.phone}
                </a>
              </div>
              {p.restriction && (
                <p className="mt-2 flex items-start gap-1.5 rounded bg-red-50 p-2 text-sm text-red-700">
                  <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    {p.restriction}
                    {p.restriction_expires_on ? ` (until ${p.restriction_expires_on})` : ''}
                  </span>
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
