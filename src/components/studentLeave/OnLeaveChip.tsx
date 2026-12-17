import { useTranslation } from 'react-i18next'

/** Small chip shown next to a student who has approved leave on the day being looked at. */
export function OnLeaveChip({ className = '' }: { className?: string }) {
  const { t } = useTranslation('studentLeave')
  return (
    <span
      data-testid="on-leave-chip"
      title={t('onLeaveHint')}
      className={`inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800 ${className}`}
    >
      {t('onLeave')}
    </span>
  )
}
