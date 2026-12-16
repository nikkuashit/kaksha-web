import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  complianceApi,
  type ReportCardBoard,
  type ReportCardFormatSettings,
  type ReportCardLanguage,
} from '../../services/api/complianceApi'
import { ReportCardFormatSelect } from './ReportCardFormatSelect'

export const FORMAT_SETTINGS_KEY = ['report-card-format-settings'] as const

/** School settings card: which board layout and language report cards use by default. */
export function ReportCardFormatCard() {
  const { t } = useTranslation('common')
  const qc = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: FORMAT_SETTINGS_KEY,
    queryFn: () => complianceApi.getFormatSettings(),
  })
  const [draft, setDraft] = useState<ReportCardFormatSettings | null>(null)
  useEffect(() => {
    if (data) {setDraft(data)}
  }, [data])

  const save = useMutation({
    mutationFn: (next: ReportCardFormatSettings) => complianceApi.updateFormatSettings(next),
    onSuccess: (saved) => {
      qc.setQueryData(FORMAT_SETTINGS_KEY, saved)
      toast.success(t('compliance.format.saved', 'Report card format saved.'))
    },
    onError: () => toast.error(t('compliance.format.saveFailed', 'Could not save the report card format.')),
  })

  if (isLoading) {
    return (
      <div role="status" className="bg-white rounded-lg border border-border p-6 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> {t('loading', 'Loading...')}
      </div>
    )
  }
  if (isError || !draft) {
    return (
      <div role="alert" className="bg-white rounded-lg border border-border p-6">
        {t('compliance.format.loadFailed', 'Could not load the report card format.')}
      </div>
    )
  }

  return (
    <section className="bg-white rounded-lg border border-border p-6 space-y-4" aria-label={t('compliance.format.title', 'Report card format')}>
      <div>
        <h2 className="text-lg font-semibold">{t('compliance.format.title', 'Report card format')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('compliance.format.description', 'Choose the board layout and language used for report card PDFs.')}
        </p>
      </div>
      <ReportCardFormatSelect
        allowDefault={false}
        board={draft.report_card_board}
        language={draft.report_card_language}
        onChange={(v) =>
          setDraft({
            report_card_board: (v.board || draft.report_card_board) as ReportCardBoard,
            report_card_language: (v.language || draft.report_card_language) as ReportCardLanguage,
          })
        }
      />
      <button
        type="button"
        disabled={save.isPending}
        onClick={() => save.mutate(draft)}
        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {t('compliance.format.save', 'Save format')}
      </button>
    </section>
  )
}
