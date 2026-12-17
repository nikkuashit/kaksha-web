import { useTranslation } from 'react-i18next'
import type { LeaveStatus } from '@/services/api/studentLeaveApi'

const STYLE: Record<LeaveStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-700',
}

/** Status is always spelled out in words, never colour alone. */
export function LeaveStatusChip({ status, className = '' }: { status: LeaveStatus; className?: string }) {
  const { t } = useTranslation('studentLeave')
  return (
    <span
      data-testid="leave-status"
      data-status={status}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLE[status]} ${className}`}
    >
      {t(`status.${status}`)}
    </span>
  )
}
