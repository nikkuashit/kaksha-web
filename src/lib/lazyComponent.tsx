import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { Skeleton } from '@/components/ui/loading-skeleton'

/**
 * Code-split a heavy leaf component (maps, charts, QR scanner) while keeping a
 * drop-in API: the returned component renders its own Suspense boundary.
 */
export function lazyComponent<P extends object>(
  loader: () => Promise<{ default: ComponentType<P> }>,
  fallback: ReactNode = <Skeleton className="h-64 w-full" />,
): ComponentType<P> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Lazy = lazy(loader) as ComponentType<any>
  function LazyWrapper(props: P) {
    return (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    )
  }
  return LazyWrapper
}
