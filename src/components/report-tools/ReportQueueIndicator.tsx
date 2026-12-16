/** Small header indicator: a spinner with the number of my exports still running, else a plain icon link. */
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { FileDown, Loader2 } from 'lucide-react'
import { useReportJobs } from '@/hooks/useReportTools'
import { isJobActive } from '@/services/api/reportToolsApi'

export function ReportQueueIndicator() {
  const { t } = useTranslation('reportTools')
  const { data } = useReportJobs()
  const jobs = data ?? []
  const active = jobs.filter(isJobActive).length
  const ready = jobs.filter((j) => j.status === 'done' && j.download_url).length
  const label = active > 0 ? t('indicator.active', { count: active }) : t('indicator.idle')
  return (
    <Link
      to="/admin/reports/queue"
      aria-label={label}
      title={label}
      className="relative p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground"
    >
      {active > 0 ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <FileDown className="w-5 h-5" aria-hidden="true" />}
      {active + ready > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] leading-4 text-center">
          {active > 0 ? active : ready}
        </span>
      )}
    </Link>
  )
}
