import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { ErrorFallback } from './ErrorFallback'
import { reportError } from '@/lib/errorReporting'
import { Button } from '@/components/ui/button'

/** Router `defaultErrorComponent`: friendly UI, retry resets the boundary and reloads route data. */
export function RouterErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  useEffect(() => {
    reportError(error)
  }, [error])
  return (
    <ErrorFallback
      error={error}
      onRetry={() => {
        reset()
        void router.invalidate()
      }}
    />
  )
}

/** Router `defaultNotFoundComponent`. */
export function RouterNotFoundComponent() {
  return (
    <div className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="max-w-md text-muted-foreground">The page you are looking for does not exist or has moved.</p>
      <Button asChild>
        <Link to="/">Go to home</Link>
      </Button>
    </div>
  )
}
