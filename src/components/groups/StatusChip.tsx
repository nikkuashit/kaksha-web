import { useTranslation } from 'react-i18next'

const STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  trial: 'bg-blue-100 text-blue-800',
  trialing: 'bg-blue-100 text-blue-800',
  past_due: 'bg-amber-100 text-amber-800',
  expired: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-200 text-gray-700',
  suspended: 'bg-red-100 text-red-800',
}

/** Subscription status as a coloured chip (text always present, colour is only a hint). */
export function StatusChip({ status }: { status: string | null | undefined }) {
  const { t } = useTranslation('groups')
  const key = (status ?? 'none').toLowerCase()
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STYLES[key] ?? 'bg-muted text-muted-foreground'}`}
    >
      {t(`status.${key}`, { defaultValue: status ?? t('status.none') })}
    </span>
  )
}
