import { Skeleton } from '@/components/ui/loading-skeleton'
import { ErrorState } from '@/components/ui/error-state'

/** A few pulsing blocks while a student page loads. */
export function PortalSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4" data-testid="portal-skeleton" aria-busy="true">
      <Skeleton className="h-24 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  )
}

export function PortalError({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <ErrorState
      title={`Could not load ${what}`}
      description="Please check your connection and try again."
      onRetry={onRetry}
    />
  )
}
