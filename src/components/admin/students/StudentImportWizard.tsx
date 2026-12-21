/**
 * Student import wizard: template -> upload -> preview -> confirm -> result.
 */
import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { BaseModal } from '../../shared'
import {
  MAX_IMPORT_BYTES,
  importErrorMessage,
  saveBlob,
  saveCredentialsCsv,
  studentImportService,
  type ImportCommitResult,
  type ImportPreview,
} from '../../../services/api/studentImportApi'

const PERCENT = 100

type Step = 'upload' | 'preview' | 'result'

interface Props {
  isOpen: boolean
  onClose: () => void
  /** Called after a commit that created or updated students, so the page can refresh. */
  onImported?: () => void
}

const STEPS: { id: Step; label: string }[] = [
  { id: 'upload', label: '1. Upload' },
  { id: 'preview', label: '2. Review' },
  { id: 'result', label: '3. Done' },
]

const BADGE: Record<string, string> = {
  ok: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  error: 'bg-red-100 text-red-700',
  skip: 'bg-gray-100 text-gray-600',
}

export function StudentImportWizard({ isOpen, onClose, onImported }: Props) {
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [updateExisting, setUpdateExisting] = useState(false)
  const [busy, setBusy] = useState<null | 'template' | 'preview' | 'commit'>(null)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [errorsOnly, setErrorsOnly] = useState(false)
  const [result, setResult] = useState<ImportCommitResult | null>(null)
  const [sheetSaved, setSheetSaved] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [cancelled, setCancelled] = useState(false)
  // Generated passwords live only here (browser memory), never in storage.
  const [sheet, setSheet] = useState<{ csv: string; filename: string } | null>(null)
  const cancelRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setStep('upload')
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
    setErrorsOnly(false)
    setSheetSaved(false)
    setProgress(null)
    setCancelled(false)
    setSheet(null)
    cancelRef.current = false
  }

  const close = () => {
    if (busy === 'commit') {
      return
    }
    reset()
    onClose()
  }

  const pickFile = (picked: File | null) => {
    setError(null)
    if (picked && picked.size > MAX_IMPORT_BYTES) {
      setFile(null)
      setError('File is larger than 5 MB.')
      return
    }
    if (picked && !/\.(xlsx|csv)$/i.test(picked.name)) {
      setFile(null)
      setError('Only .xlsx and .csv files are supported.')
      return
    }
    setFile(picked)
  }

  const downloadTemplate = async (format: 'xlsx' | 'csv') => {
    setBusy('template')
    try {
      saveBlob(await studentImportService.downloadTemplate(format), `kaksha_student_import_template.${format}`)
    } catch (e) {
      setError(importErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const runPreview = async () => {
    if (!file) {
      return
    }
    setBusy('preview')
    setError(null)
    try {
      setPreview(await studentImportService.preview(file, { updateExisting }))
      setStep('preview')
    } catch (e) {
      setError(importErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const runCommit = async () => {
    if (!preview) {
      return
    }
    setBusy('commit')
    setError(null)
    setCancelled(false)
    cancelRef.current = false
    setProgress({ done: 0, total: preview.summary.total })
    const finished = await studentImportService.commitAll(preview.token, {
      updateExisting,
      onProgress: (r) => setProgress({ done: r.next_offset, total: r.total }),
      shouldStop: () => cancelRef.current,
    })
    setBusy(null)
    const { last, rows, credentialsCsv, filename } = finished
    if (finished.error) {
      setError(importErrorMessage(finished.error) + ' Rows already imported are kept; re-upload the file to continue (existing students are skipped).')
    }
    if (!last) {
      return
    }
    const hasLogins = credentialsCsv.trim().split(/\r?\n/).length > 1
    setCancelled(finished.cancelled)
    setSheet(hasLogins ? { csv: credentialsCsv, filename: filename ?? 'parent-logins.csv' } : null)
    setResult({ ...last, rows, credentials_csv: hasLogins ? credentialsCsv : null, credentials_filename: filename })
    setStep('result')
    if (last.summary.created + last.summary.updated > 0) {
      onImported?.()
    }
  }

  const downloadSheet = () => {
    if (!sheet) {
      return
    }
    saveCredentialsCsv(sheet.csv, sheet.filename)
    setSheetSaved(true)
    toast.success('Login sheet downloaded. It cannot be downloaded again.')
  }

  const summary = preview?.summary
  const visibleRows = (preview?.rows ?? []).filter((r) => !errorsOnly || r.status === 'error')

  return (
    <BaseModal isOpen={isOpen} onClose={close} title="Import students" size="2xl" className="max-w-5xl" closeOnBackdrop={false}>
      <ol className="flex gap-2 mb-5 text-sm" aria-label="Import steps">
        {STEPS.map((s) => (
          <li
            key={s.id}
            aria-current={s.id === step ? 'step' : undefined}
            className={`px-3 py-1 rounded-full ${s.id === step ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
          >
            {s.label}
          </li>
        ))}
      </ol>

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'upload' && (
        <div className="space-y-5">
          <section className="rounded-lg border border-border p-4 bg-card">
            <h3 className="font-semibold text-foreground">Download the template</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Required columns: first_name, last_name, admission_number, date_of_birth, gender, grade, section.
              Parent details (names, parent_phone, parent_email) create parent logins; siblings sharing a phone share one login.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => downloadTemplate('xlsx')}
                disabled={busy === 'template'}
                className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" /> Excel template
              </button>
              <button
                onClick={() => downloadTemplate('csv')}
                disabled={busy === 'template'}
                className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
              >
                <Download className="w-4 h-4" /> CSV template
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-border p-4 bg-card">
            <h3 className="font-semibold text-foreground">Upload your file</h3>
            <p className="text-sm text-muted-foreground mt-1">.xlsx or .csv, up to 5 MB and 2,000 students.</p>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv"
              aria-label="Student file"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              className="mt-3 block text-sm"
            />
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
              Update students whose admission number already exists (otherwise they are skipped)
            </label>
          </section>

          <div className="flex justify-end">
            <button
              onClick={runPreview}
              disabled={!file || busy === 'preview'}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {busy === 'preview' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {busy === 'preview' ? 'Checking file...' : 'Check file'}
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && preview && summary && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            {[
              ['Rows', summary.total],
              ['Ready to import', summary.valid],
              ['Errors', summary.errors],
              ['Warnings', summary.warnings],
              ['Will be skipped', summary.skipped],
              ['New parents', summary.new_parents],
              ['Existing parents', summary.existing_parents],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-lg border border-border p-3 bg-card">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-xl font-bold text-foreground">{value}</dd>
              </div>
            ))}
          </dl>

          {preview.ignored_columns.length > 0 && (
            <p className="text-sm text-amber-700">Ignored columns: {preview.ignored_columns.join(', ')}</p>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={errorsOnly} onChange={(e) => setErrorsOnly(e.target.checked)} />
            Show errors only
          </label>

          <div className="overflow-x-auto border border-border rounded-lg max-h-80">
            <table className="w-full text-sm">
              <thead className="bg-muted sticky top-0 text-left">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Parent</th>
                  <th className="px-3 py-2">Issues</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                      {errorsOnly ? 'No rows with errors.' : 'No rows.'}
                    </td>
                  </tr>
                )}
                {visibleRows.map((r) => (
                  <tr key={r.row} className="border-t border-border align-top">
                    <td className="px-3 py-2">{r.row}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${BADGE[r.status]}`}>{r.status}</span>
                    </td>
                    <td className="px-3 py-2">
                      {r.data.first_name} {r.data.last_name}
                      <div className="text-xs text-muted-foreground">{r.data.admission_number}</div>
                    </td>
                    <td className="px-3 py-2">{r.section_label || '-'}</td>
                    <td className="px-3 py-2">
                      {r.parent.match === 'none' ? '-' : `${r.parent.name ?? ''} (${r.parent.match})`}
                    </td>
                    <td className="px-3 py-2">
                      {r.errors.map((m, i) => (
                        <div key={`e${i}`} className="text-red-700">{m.message}</div>
                      ))}
                      {r.warnings.map((m, i) => (
                        <div key={`w${i}`} className="text-amber-700">{m.message}</div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {busy === 'commit' && progress && (
            <div aria-live="polite">
              <div className="flex justify-between text-sm mb-1">
                <span>Importing... {progress.done} of {progress.total} rows</span>
                <span>{progress.total ? Math.round((progress.done / progress.total) * PERCENT) : 0}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-valuenow={progress.done}
                className="h-2 w-full rounded-full bg-muted overflow-hidden"
              >
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${progress.total ? (progress.done / progress.total) * PERCENT : 0}%` }}
                />
              </div>
              {cancelRef.current && <p className="text-xs text-muted-foreground mt-1">Stopping after the current batch...</p>}
            </div>
          )}

          <div className="flex justify-between items-center pt-2">
            <button onClick={reset} disabled={busy === 'commit'} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">
              Choose another file
            </button>
            <div className="flex items-center gap-3">
              {summary.errors > 0 && summary.valid > 0 && (
                <span className="text-sm text-muted-foreground">Rows with errors will not be imported.</span>
              )}
              {busy === 'commit' && (
                <button
                  onClick={() => {
                    cancelRef.current = true
                  }}
                  className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={runCommit}
                disabled={summary.valid === 0 || busy === 'commit'}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50"
              >
                {busy === 'commit' && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy === 'commit' ? 'Importing...' : `Import ${summary.valid} student${summary.valid === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'result' && result && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-700 font-semibold">
            <CheckCircle2 className="w-5 h-5" /> {cancelled ? 'Import stopped' : 'Import finished'}
          </div>
          {cancelled && (
            <p className="text-sm text-amber-700">
              Stopped after {result.next_offset} of {result.total} rows. The students listed as created below are saved; the remaining rows were not imported.
              Upload the file again to continue (existing students are skipped).
            </p>
          )}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            {[
              ['Created', result.summary.created],
              ['Updated', result.summary.updated],
              ['Skipped', result.summary.skipped],
              ['Failed', result.summary.failed],
              ['Parent logins created', result.summary.parents_created],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-lg border border-border p-3 bg-card">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-xl font-bold text-foreground">{value}</dd>
              </div>
            ))}
          </dl>

          {sheet ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
              <p className="text-amber-800">
                The login sheet contains the generated passwords. Download it now: it is shown only once and cannot be recovered.
              </p>
              <button
                onClick={downloadSheet}
                className="mt-3 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
              >
                <Download className="w-4 h-4" /> {sheetSaved ? 'Download again' : 'Download parent login sheet'}
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No new logins were created, so there is no login sheet.</p>
          )}

          {result.rows.some((r) => r.status === 'failed' || r.status === 'skipped') && (
            <div className="overflow-x-auto border border-border rounded-lg max-h-60">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left">
                  <tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Result</th></tr>
                </thead>
                <tbody>
                  {result.rows
                    .filter((r) => r.status === 'failed' || r.status === 'skipped')
                    .map((r) => (
                      <tr key={r.row} className="border-t border-border">
                        <td className="px-3 py-2">{r.row}</td>
                        <td className="px-3 py-2">{r.name} ({r.admission_number})</td>
                        <td className="px-3 py-2">{r.status}: {r.message}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button onClick={reset} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">Import another file</button>
            <button onClick={close} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90">Close</button>
          </div>
        </div>
      )}
    </BaseModal>
  )
}
