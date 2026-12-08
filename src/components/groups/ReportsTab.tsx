import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  groupsService,
  type GroupId,
  type GroupReportFormat,
  type GroupReportKind,
} from '../../services/api/groupsApi'

const KINDS: GroupReportKind[] = ['students', 'fees', 'attendance']
/** Student-level data: the API refuses this report (403) for group viewers. */
const OWNER_ONLY: GroupReportKind[] = ['students']
const FORMATS: GroupReportFormat[] = ['csv', 'xlsx']

export function ReportsTab({ groupId, isOwner = false }: { groupId: GroupId; isOwner?: boolean }) {
  const { t } = useTranslation('groups')
  const [busy, setBusy] = useState<string | null>(null)

  const download = async (kind: GroupReportKind, format: GroupReportFormat) => {
    const id = `${kind}-${format}`
    setBusy(id)
    try {
      await groupsService.downloadReport(groupId, kind, format)
    } catch {
      toast.error(t('reports.failed'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('reports.intro')}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {KINDS.filter((kind) => isOwner || !OWNER_ONLY.includes(kind)).map((kind) => (
          <section key={kind} aria-labelledby={`report-${kind}`} className="bg-white rounded-xl border border-border p-4">
            <h3 id={`report-${kind}`} className="font-semibold text-foreground">{t(`reports.${kind}.title`)}</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">{t(`reports.${kind}.body`)}</p>
            <div className="flex flex-wrap gap-2">
              {FORMATS.map((format) => {
                const id = `${kind}-${format}`
                return (
                  <button
                    key={format}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void download(kind, format)}
                    aria-label={t('reports.downloadLabel', { report: t(`reports.${kind}.title`), format: t(`reports.format.${format}`) })}
                    className="inline-flex items-center gap-2 px-3 min-h-10 text-sm font-medium border border-border rounded-lg hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  >
                    {busy === id ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Download className="w-4 h-4" aria-hidden />}
                    {t(`reports.format.${format}`)}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
