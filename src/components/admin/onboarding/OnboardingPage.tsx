/**
 * "Setup & data import": checklist of datasets -> upload -> review -> chunked import -> result.
 */
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '../../shared'
import { Progress } from '../../ui/progress'
import {
  MAX_ONBOARDING_BYTES,
  onboardingErrorMessage,
  onboardingService,
  saveBlob,
  type CommitChunk,
  type CommitExtras,
  type OnboardingDataset,
  type OnboardingRow,
  type UploadResult,
} from '../../../services/api/onboardingApi'
import { useInvalidateOnboarding, useOnboardingDatasets } from '../../../hooks/useOnboarding'

const PERCENT = 100
type Stage = 'setup' | 'review' | 'importing' | 'done'
type Severity = 'all' | 'error' | 'warning'

const btn = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50'
const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-primary/90`
const btnOutline = `${btn} border border-border bg-white text-foreground hover:bg-gray-50`

function DatasetStep({ ds, index, all, attention, busy, onDownload }: {
  ds: OnboardingDataset
  index: number
  all: OnboardingDataset[]
  attention: boolean
  busy: string | null
  onDownload: (key: string, fmt: 'xlsx' | 'csv') => void
}) {
  const { t } = useTranslation('onboarding')
  const needs = ds.missing_dependencies.map((k) => all.find((d) => d.key === k)?.label ?? k).join(', ')
  const status = attention
    ? { text: t('status.needsAttention'), cls: 'bg-red-100 text-red-700' }
    : ds.existing_count > 0
      ? { text: t('status.records', { count: ds.existing_count }), cls: 'bg-green-100 text-green-700' }
      : { text: t('status.notStarted'), cls: 'bg-gray-100 text-gray-600' }
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{index + 1}</span>
          <h3 className="font-medium text-foreground">{ds.label}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.cls}`}>{status.text}</span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{ds.description}</p>
        {ds.feeds && <p className="text-xs text-muted-foreground">{t('checklist.feeds', { what: ds.feeds })}</p>}
        {!ds.dependencies_met && <p className="text-xs text-amber-700">{t('checklist.needsFirst', { what: needs })}</p>}
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" className={btnOutline} disabled={busy !== null} aria-label={`${t('checklist.downloadOne')}: ${ds.label} (Excel)`}
          onClick={() => onDownload(ds.key, 'xlsx')}>
          <Download className="h-4 w-4" aria-hidden /> {t('checklist.downloadXlsx')}
        </button>
        <button type="button" className={btnOutline} disabled={busy !== null} aria-label={`${t('checklist.downloadOne')}: ${ds.label} (CSV)`}
          onClick={() => onDownload(ds.key, 'csv')}>
          {t('checklist.downloadCsv')}
        </button>
      </div>
    </li>
  )
}

export function OnboardingPage() {
  const { t } = useTranslation('onboarding')
  const datasets = useOnboardingDatasets()
  const invalidate = useInvalidateOnboarding()
  const [stage, setStage] = useState<Stage>('setup')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [run, setRun] = useState<UploadResult | null>(null)
  const [csvDataset, setCsvDataset] = useState('')
  const [tab, setTab] = useState('')
  const [severity, setSeverity] = useState<Severity>('all')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [result, setResult] = useState<CommitChunk | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [extras, setExtras] = useState<CommitExtras>({})
  const stopRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const list = datasets.data ?? []

  const download = async (job: string, fn: () => Promise<Blob>, filename: string) => {
    setBusy(job)
    try {
      saveBlob(await fn(), filename)
    } catch (e) {
      toast.error(onboardingErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const onFile = async (file: File | undefined) => {
    if (!file) {return}
    setError(null)
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setError(t('upload.wrongType'))
      return
    }
    if (file.size > MAX_ONBOARDING_BYTES) {
      setError(t('upload.tooBig'))
      return
    }
    setBusy('upload')
    try {
      const res = await onboardingService.upload(file, file.name.toLowerCase().endsWith('.csv') ? csvDataset || undefined : undefined)
      setRun(res)
      setTab(res.order[0] ?? '')
      setSeverity('all')
      setStage('review')
    } catch (e) {
      setError(onboardingErrorMessage(e))
    } finally {
      setBusy(null)
      if (inputRef.current) {inputRef.current.value = ''}
    }
  }

  const reset = () => {
    setStage('setup')
    setRun(null)
    setResult(null)
    setNotice(null)
    setError(null)
    invalidate()
  }

  const startImport = async () => {
    if (!run) {return}
    setConfirmOpen(false)
    stopRef.current = false
    setNotice(null)
    setExtras({})
    setProgress({ done: 0, total: run.commit.total })
    setStage('importing')
    const validOnly = run.totals.errors > 0 || Object.keys(run.sheet_errors).length > 0
    const out = await onboardingService.commitAll(run.id, {
      validOnly,
      onProgress: (c) => setProgress({ done: c.next_offset, total: c.total }),
      shouldStop: () => stopRef.current,
    })
    if (out.last) {setResult(out.last)}
    setExtras(out.extras ?? {})
    if (out.error) {setNotice(onboardingErrorMessage(out.error) || t('progress.failed'))}
    else if (out.cancelled) {setNotice(t('progress.stopped'))}
    setStage('done')
    invalidate()
  }

  const hasMistakes = !!run && (run.totals.errors > 0 || Object.keys(run.sheet_errors).length > 0)
  const nothingToImport = !!run && run.totals.create + run.totals.update === 0
  const attention = (key: string) => !!run && ((run.datasets[key]?.errors ?? 0) > 0 || !!run.sheet_errors[key])

  const issues: OnboardingRow[] = (run?.issues ?? []).filter((r) => {
    if (tab && r.sheet !== tab) {return false}
    if (severity === 'error') {return r.errors.length > 0}
    if (severity === 'warning') {return r.errors.length === 0 && r.warnings.length > 0}
    return true
  })
  const issueMessages = issues.flatMap((r) => [
    ...r.errors.map((m) => ({ r, m, kind: 'error' as const })),
    ...r.warnings.map((m) => ({ r, m, kind: 'warning' as const })),
  ]).filter((x) => severity === 'all' || x.kind === severity)
  const counts = tab && run ? run.datasets[tab] : undefined

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span>{error}</span>
        </div>
      )}

      {stage === 'setup' && (
        <>
          <section aria-labelledby="ob-checklist" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="ob-checklist" className="text-lg font-medium">{t('checklist.title')}</h2>
                <p className="text-sm text-muted-foreground">{t('checklist.hint')}</p>
              </div>
              <button type="button" className={btnPrimary} disabled={busy !== null || datasets.isLoading}
                onClick={() => void download('workbook', () => onboardingService.downloadWorkbook(), 'kaksha_setup_workbook.xlsx')}>
                {busy === 'workbook' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileSpreadsheet className="h-4 w-4" aria-hidden />}
                {t('checklist.downloadWorkbook')}
              </button>
            </div>
            {datasets.isLoading && <p role="status" className="text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" aria-hidden />...</p>}
            {datasets.isError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {t('checklist.loadError')}{' '}
                <button type="button" className="underline" onClick={() => void datasets.refetch()}>{t('checklist.retry')}</button>
              </div>
            )}
            {datasets.isSuccess && list.length === 0 && <p className="text-sm text-muted-foreground">{t('checklist.empty')}</p>}
            <ol className="space-y-2">
              {list.map((ds, i) => (
                <DatasetStep key={ds.key} ds={ds} index={i} all={list} attention={attention(ds.key)} busy={busy}
                  onDownload={(key, fmt) => void download(`${key}-${fmt}`, () => onboardingService.downloadDatasetTemplate(key, fmt),
                    fmt === 'csv' ? `kaksha_${key}_template.csv` : `kaksha_${key}_template.xlsx`)} />
              ))}
            </ol>
          </section>

          <section aria-labelledby="ob-upload" className="space-y-3">
            <h2 id="ob-upload" className="text-lg font-medium">{t('upload.title')}</h2>
            <label htmlFor="ob-csv-dataset" className="block text-sm text-muted-foreground">{t('upload.csvDataset')}</label>
            <select id="ob-csv-dataset" value={csvDataset} onChange={(e) => setCsvDataset(e.target.value)}
              className="w-full rounded-lg border border-border bg-white p-2 text-sm sm:w-72">
              <option value="">{t('upload.csvAuto')}</option>
              {list.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
            </select>
            <div
              className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-white p-8 text-center"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]) }}
            >
              {busy === 'upload' ? <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden /> : <Upload className="h-8 w-8 text-primary" aria-hidden />}
              <p className="font-medium">{busy === 'upload' ? t('upload.uploading') : t('upload.drop')}</p>
              <p className="text-xs text-muted-foreground">{t('upload.formats')}</p>
              <input ref={inputRef} id="ob-file" type="file" accept=".xlsx,.csv" className="sr-only" aria-label={t('upload.label')}
                disabled={busy !== null} onChange={(e) => void onFile(e.target.files?.[0])} />
              <button type="button" className={btnPrimary} disabled={busy !== null} onClick={() => inputRef.current?.click()}>{t('upload.choose')}</button>
            </div>
          </section>
        </>
      )}

      {stage === 'review' && run && (
        <section aria-labelledby="ob-review" className="space-y-4">
          <div>
            <h2 id="ob-review" className="text-lg font-medium">{t('review.title')}</h2>
            <p className="text-sm text-muted-foreground">{t('review.file', { name: run.filename })}</p>
          </div>
          {run.warnings.map((w) => <p key={w} className="text-sm text-amber-700">{w}</p>)}
          <div role="tablist" aria-label={t('review.title')} className="flex gap-2 overflow-x-auto pb-1">
            {run.order.map((key) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm ${tab === key ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-white'}`}>
                {run.labels[key] ?? key}
                {attention(key) && <span className="ml-1 text-red-600" aria-hidden>●</span>}
              </button>
            ))}
          </div>
          {run.sheet_errors[tab] && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{t('review.sheetError', { message: run.sheet_errors[tab] })}</p>
          )}
          {(run.ignored_columns[tab]?.length ?? 0) > 0 && (
            <p className="text-sm text-amber-700">{t('review.ignoredColumns', { columns: run.ignored_columns[tab]?.join(', ') })}</p>
          )}
          {counts && (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([['willCreate', counts.create, 'text-green-700'], ['willUpdate', counts.update, 'text-blue-700'],
                ['unchanged', counts.unchanged, 'text-gray-600'], ['errors', counts.errors, 'text-red-700']] as const).map(([k, n, cls]) => (
                <div key={k} className="rounded-xl border border-border bg-white p-3">
                  <dt className="text-xs text-muted-foreground">{t(`review.${k}`)}</dt>
                  <dd className={`text-2xl font-semibold ${cls}`}>{n}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="ob-severity" className="sr-only">{t('review.tableLabel')}</label>
            <select id="ob-severity" value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}
              className="rounded-lg border border-border bg-white p-2 text-sm">
              <option value="all">{t('review.filterAll')}</option>
              <option value="error">{t('review.filterErrors')}</option>
              <option value="warning">{t('review.filterWarnings')}</option>
            </select>
          </div>
          {issueMessages.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-green-700"><CheckCircle2 className="h-4 w-4" aria-hidden />{t('review.noIssues')}</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-white">
              <table className="w-full text-left text-sm" aria-label={t('review.tableLabel')}>
                <thead className="bg-gray-50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th scope="col" className="p-2">{t('review.colSheet')}</th>
                    <th scope="col" className="p-2">{t('review.colRow')}</th>
                    <th scope="col" className="p-2">{t('review.colColumn')}</th>
                    <th scope="col" className="p-2">{t('review.colMessage')}</th>
                  </tr>
                </thead>
                <tbody>
                  {issueMessages.map(({ r, m, kind }, i) => (
                    <tr key={`${r.sheet}-${r.row}-${i}`} className="border-t border-border">
                      <td className="p-2">{run.labels[r.sheet] ?? r.sheet}</td>
                      <td className="p-2">{r.row}</td>
                      <td className="p-2">{m.column || '-'}</td>
                      <td className={`p-2 ${kind === 'error' ? 'text-red-700' : 'text-amber-700'}`}>{m.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {run.issues_truncated && <p className="text-xs text-muted-foreground">{t('review.issuesCap')}</p>}
          {hasMistakes && <p className="text-sm text-muted-foreground">{t('review.mistakesHint')}</p>}
          {nothingToImport && !hasMistakes && <p className="text-sm text-muted-foreground">{t('review.nothingToImport')}</p>}
          <div className="flex flex-wrap gap-2">
            {run.totals.errors > 0 && (
              <button type="button" className={btnOutline} disabled={busy !== null}
                onClick={() => void download('errors', () => onboardingService.downloadErrors(run.id), 'kaksha_import_errors.xlsx')}>
                <Download className="h-4 w-4" aria-hidden /> {t('review.downloadErrors')}
              </button>
            )}
            <button type="button" className={btnPrimary} disabled={nothingToImport || busy !== null} onClick={() => setConfirmOpen(true)}>
              {hasMistakes ? t('review.importValid') : t('review.importAll')}
            </button>
            <button type="button" className={btnOutline} onClick={() => { void onboardingService.cancel(run.id).catch(() => undefined); reset() }}>
              {t('review.startOver')}
            </button>
          </div>
          <ConfirmDialog isOpen={confirmOpen} title={t('confirm.title')} variant="info" confirmText={t('confirm.confirm')} cancelText={t('confirm.cancel')}
            message={<>{t('confirm.body')}{hasMistakes ? ` ${t('confirm.validOnly')}` : ''}</>}
            onConfirm={() => void startImport()} onClose={() => setConfirmOpen(false)} />
        </section>
      )}

      {stage === 'importing' && (
        <section className="space-y-3 rounded-xl border border-border bg-white p-6" aria-live="polite">
          <h2 className="flex items-center gap-2 text-lg font-medium"><Loader2 className="h-5 w-5 animate-spin" aria-hidden />{t('progress.title')}</h2>
          <Progress aria-label={t('progress.label')} value={progress.total ? Math.round((progress.done / progress.total) * PERCENT) : 0} />
          <p className="text-sm text-muted-foreground">{t('progress.rows', { done: progress.done, total: progress.total })}</p>
          <button type="button" className={btnOutline} onClick={() => { stopRef.current = true }}>{t('progress.stop')}</button>
        </section>
      )}

      {stage === 'done' && (
        <section className="space-y-4" aria-labelledby="ob-done">
          <h2 id="ob-done" className="flex items-center gap-2 text-lg font-medium"><CheckCircle2 className="h-5 w-5 text-green-600" aria-hidden />{t('result.title')}</h2>
          {notice && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}
          <ul className="space-y-2">
            {Object.entries(result?.commit.summary ?? {}).map(([key, c]) => {
              const ds = list.find((d) => d.key === key)
              const name = result?.labels[key] ?? ds?.label ?? key
              return (
                <li key={key} className="flex flex-col gap-1 rounded-xl border border-border bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{name}</p>
                    <p className="text-sm text-muted-foreground">
                      {t('result.created')}: {c.created} · {t('result.updated')}: {c.updated} · {t('result.unchanged')}: {c.unchanged}
                      {c.failed > 0 && <> · <span className="text-red-700">{t('result.failed')}: {c.failed}</span></>}
                      {c.skipped > 0 && <> · {t('result.skipped')}: {c.skipped}</>}
                    </p>
                  </div>
                  {ds?.module_link && <a className="text-sm text-primary underline" href={ds.module_link}>{t('result.open', { name })}</a>}
                </li>
              )
            })}
          </ul>
          {(result?.commit.summary && Object.values(result.commit.summary).some((c) => c.failed > 0)) && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{t('result.failedHint')}</p>
              <button type="button" className={btnOutline} onClick={() => result && void download('errors', () => onboardingService.downloadErrors(result.id), 'kaksha_import_errors.xlsx')}>
                <Download className="h-4 w-4" aria-hidden /> {t('review.downloadErrors')}
              </button>
            </div>
          )}
          {Object.entries(extras).filter(([, e]) => e.count > 0).length > 0 && (
            <div role="alert" className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <h3 className="font-medium text-amber-900">{t('result.credentialsTitle')}</h3>
              <p className="text-sm text-amber-900">{t('result.credentialsWarning')}</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(extras).filter(([, e]) => e.count > 0).map(([name, e]) => (
                  <button key={name} type="button" className={btnPrimary}
                    onClick={() => saveBlob(new Blob(['\uFEFF' + e.csv], { type: 'text/csv;charset=utf-8' }), e.filename)}>
                    <Download className="h-4 w-4" aria-hidden /> {t('result.credentialsDownload', { name: e.filename, count: e.count })}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" className={btnPrimary} onClick={reset}>{t('result.again')}</button>
        </section>
      )}
    </div>
  )
}
