/** Chronic-absence callout for the principal's Today view and the student page header. */
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { useStudentChronicFlag } from '@/hooks/useReportTools'

export interface ChronicToday {
  count: number
  window_days: number
  top: { student_id: string; name: string; section: string; absent_days: number; current_streak: number }[]
}

/** Today view: presentational, data comes from the principal_today payload. */
export function ChronicAbsenceBanner({ data }: { data: ChronicToday }) {
  const { t } = useTranslation('reportTools')
  if (data.count <= 0) {return null}
  return (
    <div role="status" className="rounded-lg border border-border border-l-4 border-l-red-500 bg-white p-3 text-sm">
      <p className="flex items-center gap-2 font-medium text-red-700">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        {t('chronic.banner', { count: data.count, days: data.window_days })}
      </p>
      {data.top.length > 0 && (
        <p className="mt-1 text-muted-foreground">
          {data.top.map((s) => `${s.name} (${t('chronic.absentDays', { count: s.absent_days })})`).join(', ')}
        </p>
      )}
      <Link to="/admin/reports/absence" className="mt-1 inline-block text-primary hover:underline">{t('chronic.openReport')}</Link>
    </div>
  )
}

/** Student page: a chip only when this student is over the threshold. */
export function StudentChronicFlag({ studentId }: { studentId: string }) {
  const { t } = useTranslation('reportTools')
  const { data } = useStudentChronicFlag(studentId)
  if (!data?.chronic) {return null}
  return (
    <p role="status" className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
      {t('chronic.student', { absent: data.absent_days, marked: data.marked_days, days: data.window_days })}
    </p>
  )
}
