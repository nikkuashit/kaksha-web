import type { ReactNode } from 'react'
import { Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { StudentLeaveRequest } from '@/services/api/studentLeaveApi'
import { LeaveStatusChip } from './LeaveStatusChip'
import { formatDay, formatLeaveRange } from './leaveFormat'

interface Props {
  request: StudentLeaveRequest
  /** Show the child's name and section (teacher / admin lists). */
  showStudent?: boolean
  actions?: ReactNode
}

/** One leave request: dates, status, reason, decision note, medical note link. */
export function LeaveRequestCard({ request: r, showStudent, actions }: Props) {
  const { t, i18n } = useTranslation('studentLeave')
  const lang = i18n.resolvedLanguage ?? 'en'
  const range = formatLeaveRange(r.from_date, r.to_date, lang)
  return (
    <li
      className="rounded-lg border border-border bg-white p-4 space-y-2"
      data-testid="leave-request"
      data-request-id={r.id}
      aria-label={`${showStudent ? `${r.student_name}, ` : ''}${range}, ${t(`status.${r.status}`)}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {showStudent && (
            <p className="font-medium truncate">
              {r.student_name}
              {r.section_name && <span className="ml-2 text-sm font-normal text-muted-foreground">{r.section_name}</span>}
            </p>
          )}
          <p className={showStudent ? 'text-sm' : 'font-medium'}>
            {range} <span className="text-muted-foreground font-normal">({t('days', { count: r.days })})</span>
          </p>
          {r.half_day && r.session && (
            <p className="text-sm text-muted-foreground">{t('halfDay', { session: t(`session.${r.session}`) })}</p>
          )}
        </div>
        <LeaveStatusChip status={r.status} />
      </div>
      <p className="text-sm">
        <span className="font-medium">{t(`reason.${r.reason_type}`)}</span>
        {r.reason && <span className="text-muted-foreground">{': '}{r.reason}</span>}
      </p>
      {r.attachment_url && (
        <a
          href={r.attachment_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-blue-700 hover:underline min-h-[44px] sm:min-h-0"
        >
          <Paperclip className="w-4 h-4" aria-hidden />
          {t('parent.medicalNote')}: {t('parent.viewNote')}
        </a>
      )}
      {r.decision_note && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm">
          <span className="font-medium">{t('parent.teacherNote')}: </span>
          {r.decision_note}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {showStudent && r.requested_by_name ? `${t('decide.requestedBy', { name: r.requested_by_name })} · ` : ''}
        {t('parent.appliedOn', { date: formatDay(r.created_at.slice(0, 10), lang) })}
        {r.decided_by_name && r.status !== 'pending' && r.status !== 'cancelled'
          ? ` · ${t('decide.decidedBy', { status: t(`status.${r.status}`), name: r.decided_by_name })}`
          : ''}
      </p>
      {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
    </li>
  )
}
