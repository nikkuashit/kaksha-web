import { useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  /** Human message. Never pass a raw error.message here. */
  title?: string
  description?: string
  /** Technical detail, hidden behind a "Show details" toggle. */
  detail?: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this. Please check your connection and try again.',
  detail,
  onRetry,
  retryLabel = 'Retry',
  className = '',
}: ErrorStateProps) {
  const [showDetail, setShowDetail] = useState(false)
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
    >
      <div className="mb-4 p-4 bg-red-50 rounded-full">
        <AlertTriangle className="h-10 w-10 text-red-500" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 max-w-md mb-4">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="min-h-11">
          <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
      {detail && (
        <div className="mt-4 max-w-md">
          <button
            type="button"
            className="text-xs text-gray-500 underline"
            onClick={() => setShowDetail((v) => !v)}
            aria-expanded={showDetail}
          >
            {showDetail ? 'Hide details' : 'Show details'}
          </button>
          {showDetail && (
            <pre className="mt-2 text-xs text-left text-gray-600 bg-gray-50 rounded p-2 whitespace-pre-wrap break-words">
              {detail}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
