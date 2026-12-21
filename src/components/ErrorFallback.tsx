import { Button } from '@/components/ui/button'

interface ErrorFallbackProps {
  error?: unknown
  onRetry: () => void
  title?: string
  message?: string
}

/** Friendly full-page error UI. Details are shown in development only. */
export function ErrorFallback({
  error,
  onRetry,
  title = 'Something went wrong',
  message = 'An unexpected error occurred. You can try again, or reload the page.',
}: ErrorFallbackProps) {
  const details = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : typeof error === 'string' ? error : ''
  return (
    <div role="alert" className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-md text-muted-foreground">{message}</p>
      <div className="flex gap-3">
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
      {import.meta.env.DEV && details && (
        <pre className="max-h-64 max-w-full overflow-auto rounded bg-muted p-3 text-left text-xs">{details}</pre>
      )}
    </div>
  )
}
