import { useTranslation } from 'react-i18next'
import { usePendingLeaveCount } from '@/hooks/useStudentLeave'

/** Count of leave requests waiting for the teacher (nav badge). Renders nothing for 0 or on error. */
export function PendingLeaveBadge() {
  const { t } = useTranslation('studentLeave')
  const { data } = usePendingLeaveCount()
  if (!data || data <= 0) {return null}
  return (
    <span
      data-testid="pending-leave-badge"
      aria-label={`${t('staff.pending')}: ${data}`}
      className="ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-semibold text-white"
    >
      {data > 99 ? '99+' : data}
    </span>
  )
}
