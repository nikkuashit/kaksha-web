/** My report jobs: status, download, retry, remove. */
import { intlLocale } from '@/lib/locale'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Download, Loader2, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { useDeleteJob, useReportJobs, useRetryJob } from '@/hooks/useReportTools'
import { isJobActive, reportToolsError, type ReportJob } from '@/services/api/reportToolsApi'
import { dynamicKey } from '../../lib/dynamicKey'

const STATUS_STYLE: Record<ReportJob['status'], string> = {
  queued: 'bg-amber-100 text-amber-800',
  running: 'bg-blue-100 text-blue-800',
  done: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-100 text-red-800',
}

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString(intlLocale(), { dateStyle: 'medium', timeStyle: 'short' }) : '')

export function ReportQueue() {
  const { t } = useTranslation(['reportTools', 'common'])
  const jobs = useReportJobs()
  const retry = useRetryJob()
  const del = useDeleteJob()

  const onRetry = async (id: string) => {
    try { await retry.mutateAsync(id); toast.info(t('queue.retried')) } catch (err) { toast.error(reportToolsError(err)) }
  }
  const onDelete = async (id: string) => {
    try { await del.mutateAsync(id) } catch (err) { toast.error(reportToolsError(err)) }
  }

  if (jobs.isLoading) {
    return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t('common:loading')}</p>
  }
  if (jobs.isError) {
    return <ErrorState description={reportToolsError(jobs.error)} onRetry={() => void jobs.refetch()} retryLabel={t('common:retry')} />
  }
  const rows = jobs.data ?? []
  if (rows.length === 0) {
    return <p className="rounded-lg border border-border bg-white p-6 text-center text-sm text-muted-foreground">{t('queue.empty')}</p>
  }
  return (
    <div className="bg-white rounded-lg border border-border overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            {['report', 'status', 'requested', 'rows', 'actions'].map((k) => <th key={k} scope="col" className="px-3 py-2 font-medium">{t(dynamicKey(`queue.col.${k}`))}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((j) => (
            <tr key={j.id} className="border-t border-border align-top">
              <td className="px-3 py-2">
                {j.title || t(`queue.kind.${j.kind}`)}
                <span className="block text-xs text-muted-foreground uppercase">{j.file_format}{j.watermark_text ? ` - ${j.watermark_text}` : ''}</span>
              </td>
              <td className="px-3 py-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[j.status]}`}>
                  {isJobActive(j) && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                  {t(`queue.status.${j.status}`)}
                </span>
                {j.status === 'failed' && j.error && <span className="block text-xs text-red-700 mt-1">{j.error}</span>}
                {j.expired && <span className="block text-xs text-muted-foreground mt-1">{t('queue.expired')}</span>}
              </td>
              <td className="px-3 py-2 whitespace-nowrap">{fmt(j.created_at)}</td>
              <td className="px-3 py-2">{j.row_count ?? ''}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-2">
                  {j.download_url && (
                    <a href={j.download_url} rel="noopener" className="inline-flex items-center gap-1 text-primary hover:underline">
                      <Download className="h-4 w-4" aria-hidden="true" />{t('queue.download')}
                    </a>
                  )}
                  {(j.status === 'failed' || j.expired) && (
                    <Button type="button" size="xs" variant="outline" disabled={retry.isPending} onClick={() => void onRetry(j.id)}>
                      <RotateCcw aria-hidden="true" />{t('queue.retry')}
                    </Button>
                  )}
                  {!isJobActive(j) && (
                    <Button type="button" size="xs" variant="ghost" aria-label={t('queue.remove')} onClick={() => void onDelete(j.id)}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
