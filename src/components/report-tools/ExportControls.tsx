/**
 * CSV / Excel / PDF export buttons with an optional PDF watermark.
 * The API runs small exports at once and queues big ones; either way the result is a job.
 */
import { dynamicKey } from '@/lib/dynamicKey'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Download, Loader2 } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import {
  reportToolsError, type ExportFormat, type ReportJob, type Watermark,
} from '@/services/api/reportToolsApi'
import { DEFAULT_WATERMARK, jobOutcome, startDownload, WATERMARK_MAX } from './exportJob'

interface Props {
  onExport: (format: ExportFormat, watermark: Watermark) => Promise<ReportJob>
  disabled?: boolean
}

const FORMATS: { id: ExportFormat; labelKey: string }[] = [
  { id: 'csv', labelKey: 'export.csv' },
  { id: 'excel', labelKey: 'export.excel' },
  { id: 'pdf', labelKey: 'export.pdf' },
]

export function ExportControls({ onExport, disabled }: Props) {
  const { t } = useTranslation('reportTools')
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const [mark, setMark] = useState(false)
  const [text, setText] = useState(DEFAULT_WATERMARK)

  const run = async (format: ExportFormat) => {
    setBusy(format)
    try {
      const job = await onExport(format, { enabled: mark && format === 'pdf', text })
      const outcome = jobOutcome(job)
      if (outcome === 'downloaded' && job.download_url) {
        startDownload(job.download_url)
        toast.success(t('export.ready'))
      } else if (outcome === 'failed') {
        toast.error(job.error || t('export.failed'))
      } else {
        toast.info(t('export.queued'))
      }
    } catch (err) {
      toast.error(reportToolsError(err, t('export.failed')))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {FORMATS.map((f) => (
        <Button
          key={f.id}
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || busy !== null}
          onClick={() => void run(f.id)}
        >
          {busy === f.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
          {t(dynamicKey(f.labelKey))}
        </Button>
      ))}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={mark} onChange={(e) => setMark(e.target.checked)} />
        {t('export.watermark')}
      </label>
      {mark && (
        <input
          aria-label={t('export.watermarkText')}
          value={text}
          maxLength={WATERMARK_MAX}
          onChange={(e) => setText(e.target.value)}
          className="px-2 py-1 border border-border rounded-md text-sm w-44"
        />
      )}
      <Link to="/admin/reports/queue" className="text-sm text-primary ml-auto">{t('export.openQueue')}</Link>
    </div>
  )
}
