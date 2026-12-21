import { useTranslation } from 'react-i18next'
import { ErrorState } from '../ui/error-state'
import { SkeletonCard } from '../ui/loading-skeleton'
import { isNotFound } from './isNotFound'

export function SectionLoading({ label }: { label: string }) {
  return <div role="status" aria-label={label}><SkeletonCard /></div>
}

/** 404 (not your child) gets a calm explanation; anything else is a retryable error. */
export function SectionError({ ns, error, onRetry }: { ns: 'behaviour' | 'vaccinations'; error: unknown; onRetry: () => void }) {
  const { t } = useTranslation('parent')
  if (isNotFound(error)) {
    return <ErrorState title={t(`${ns}.unavailable`)} description={t(`${ns}.unavailableBody`)} />
  }
  return <ErrorState title={t(`${ns}.loadError`)} description={t(`${ns}.loadErrorBody`)} retryLabel={t(`${ns}.retry`)} onRetry={onRetry} />
}

export function SectionEmpty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-card p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  )
}
