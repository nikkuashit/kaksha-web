import { Link } from '@tanstack/react-router'
import { CalendarOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useChildrenLeaveSummary } from '@/hooks/useStudentLeave'
import { formatLeaveRange } from './leaveFormat'

/** Card on the child page: "Leave: Approved 12-14 Dec" (next upcoming leave) with a link to manage it. */
export function ChildLeaveCard({ childId }: { childId: string }) {
  const { t, i18n } = useTranslation('studentLeave')
  const { data, isLoading, isError } = useChildrenLeaveSummary()
  const row = data?.find((c) => c.student_id === childId)
  const next = row?.upcoming[0]
  const lang = i18n.resolvedLanguage ?? 'en'
  return (
    <Link
      to="/parent/leave"
      search={{ child: childId }}
      className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
      data-testid="child-leave-card"
    >
      <CalendarOff className="w-6 h-6 text-orange-600 mb-2" aria-hidden />
      <div className="font-medium">{t('card.title')}</div>
      <div className="text-sm text-muted-foreground mt-1" aria-live="polite">
        {isLoading ? '...' : isError ? t('card.loadError')
          : next
            ? t('card.next', { status: t(`status.${next.status}`), range: formatLeaveRange(next.from_date, next.to_date, lang) })
            : t('card.none')}
      </div>
      {!!row && row.pending_count > 0 && next?.status !== 'pending' && (
        <div className="text-xs text-amber-700 mt-1">{t('card.pendingMore', { count: row.pending_count })}</div>
      )}
    </Link>
  )
}
