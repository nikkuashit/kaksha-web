import type { ErrorInfo } from 'react'

/**
 * Single hook point for render/route errors. Logs in development; in
 * production it is intentionally a no-op until an error tracker (Sentry etc.)
 * is wired in here.
 */
export function reportError(error: unknown, info?: Pick<ErrorInfo, 'componentStack'> | { componentStack?: string | null }): void {
  if (import.meta.env.DEV) {
    console.error('[reportError]', error, info?.componentStack ?? '')
  }
  // production: send to error tracker here
}
