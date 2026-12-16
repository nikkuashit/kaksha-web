/**
 * TC and CC register: sequential, gap-free numbering per school and academic year.
 * Entries are immutable; a wrong certificate is cancelled and re-issued as a duplicate.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { IssueCertificateDialog } from './IssueCertificateDialog'
import { complianceApi, type CertType, type IssuedCertificate } from '../../services/api/complianceApi'

const REGISTER_KEY = ['cert-register'] as const

export function CertificateRegister() {
  const { t } = useTranslation('common')
  const qc = useQueryClient()
  const [certType, setCertType] = useState<CertType | ''>('')
  const [search, setSearch] = useState('')
  const [issuing, setIssuing] = useState<{ duplicateOf: IssuedCertificate | null } | null>(null)
  const [cancelling, setCancelling] = useState<IssuedCertificate | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  const filters = { cert_type: certType, search }
  const { data = [], isLoading, isError } = useQuery({
    queryKey: [...REGISTER_KEY, filters],
    queryFn: () => complianceApi.listRegister(filters),
  })
  const series = useQuery({ queryKey: ['cert-series'], queryFn: () => complianceApi.getSeries() })
  const [prefixes, setPrefixes] = useState<Record<string, string>>({})

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: REGISTER_KEY })
    void qc.invalidateQueries({ queryKey: ['cert-series'] })
  }

  const doCancel = async () => {
    if (!cancelling || !cancelReason.trim()) {return}
    try {
      await complianceApi.cancel(cancelling.id, cancelReason.trim())
      toast.success(t('compliance.register.cancelDone', 'Certificate cancelled.'))
      setCancelling(null)
      setCancelReason('')
      refresh()
    } catch {
      toast.error(t('compliance.register.cancelFailed', 'Could not cancel the certificate.'))
    }
  }

  const savePrefix = async (type: CertType) => {
    try {
      await complianceApi.setPrefix(type, prefixes[type] ?? '')
      refresh()
    } catch {
      toast.error(t('compliance.register.prefixLocked', 'Locked once a number is issued'))
    }
  }

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">{t('compliance.register.title', 'TC and CC register')}</h1>
          <div className="flex gap-2">
            <button type="button" onClick={() => void complianceApi.downloadRegister('csv', filters)}
              className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg text-sm">
              <Download className="w-4 h-4" /> {t('compliance.register.exportCsv', 'Export CSV')}
            </button>
            <button type="button" onClick={() => void complianceApi.downloadRegister('xlsx', filters)}
              className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg text-sm">
              <Download className="w-4 h-4" /> {t('compliance.register.exportXlsx', 'Export Excel')}
            </button>
            <button type="button" onClick={() => setIssuing({ duplicateOf: null })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
              {t('compliance.register.issue', 'Issue certificate')}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-border p-4 grid gap-3 md:grid-cols-2">
          {(series.data ?? []).map((s) => (
            <div key={s.cert_type} className="flex items-end gap-2 text-sm">
              <label className="flex flex-col gap-1 font-medium">
                {t('compliance.register.prefix', 'Number prefix')} ({s.cert_type.toUpperCase()}, {s.academic_year_name})
                <input aria-label={`${s.cert_type}-prefix`} className="px-3 py-2 border border-border rounded-lg w-32"
                  value={prefixes[s.cert_type] ?? s.prefix} disabled={s.last_number > 0}
                  onChange={(e) => setPrefixes({ ...prefixes, [s.cert_type]: e.target.value })} />
              </label>
              {s.last_number > 0 ? (
                <span className="text-muted-foreground">{t('compliance.register.prefixLocked', 'Locked once a number is issued')} ({s.last_number})</span>
              ) : (
                <button type="button" onClick={() => void savePrefix(s.cert_type)} className="px-3 py-2 border border-border rounded-lg">
                  {t('compliance.register.prefixSave', 'Save prefix')}
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <select aria-label={t('compliance.register.type', 'Type')} className="px-3 py-2 border border-border rounded-lg text-sm bg-white"
            value={certType} onChange={(e) => setCertType(e.target.value as CertType | '')}>
            <option value="">{t('compliance.register.all', 'All')}</option>
            <option value="tc">{t('compliance.register.tc', 'Transfer Certificate')}</option>
            <option value="cc">{t('compliance.register.cc', 'Character Certificate')}</option>
          </select>
          <input aria-label={t('compliance.register.search', 'Search number or student')}
            placeholder={t('compliance.register.search', 'Search number or student')}
            className="px-3 py-2 border border-border rounded-lg text-sm w-72" value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>

        {isLoading ? (
          <div role="status" className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('loading', 'Loading...')}</div>
        ) : isError ? (
          <div role="alert">{t('compliance.register.loadFailed', 'Could not load the register.')}</div>
        ) : data.length === 0 ? (
          <p className="text-muted-foreground">{t('compliance.register.empty', 'No certificates in the register yet.')}</p>
        ) : (
          <div className="bg-white rounded-lg border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="p-3">{t('compliance.register.number', 'Register no.')}</th>
                  <th className="p-3">{t('compliance.register.type', 'Type')}</th>
                  <th className="p-3">{t('compliance.register.student', 'Student')}</th>
                  <th className="p-3">{t('compliance.register.date', 'Issue date')}</th>
                  <th className="p-3">{t('compliance.register.status', 'Status')}</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="p-3 font-mono">{c.number}</td>
                    <td className="p-3">
                      {c.cert_type.toUpperCase()}
                      {c.is_duplicate && <span className="ml-2 text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">{t('compliance.register.duplicate', 'Duplicate')}</span>}
                    </td>
                    <td className="p-3">{c.student_name} ({c.admission_number})</td>
                    <td className="p-3">{c.issue_date}</td>
                    <td className="p-3">
                      {c.status === 'cancelled' ? t('compliance.register.cancelled', 'Cancelled') : t('compliance.register.issued', 'Issued')}
                    </td>
                    <td className="p-3 flex gap-2 justify-end">
                      <button type="button" onClick={() => void complianceApi.downloadCertificatePdf(c)}
                        className="flex items-center gap-1 text-primary hover:underline">
                        <FileText className="w-4 h-4" /> {t('compliance.register.download', 'PDF')}
                      </button>
                      <button type="button" onClick={() => setIssuing({ duplicateOf: c })} className="text-primary hover:underline">
                        {t('compliance.register.duplicateCopy', 'Issue duplicate')}
                      </button>
                      {c.status === 'issued' && (
                        <button type="button" onClick={() => setCancelling(c)} className="text-destructive hover:underline">
                          {t('compliance.register.cancel', 'Cancel')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {issuing && (
        <IssueCertificateDialog duplicateOf={issuing.duplicateOf} onClose={() => setIssuing(null)}
          onIssued={() => { setIssuing(null); refresh() }} />
      )}

      {cancelling && (
        <div role="dialog" aria-modal="true" aria-label={t('compliance.register.cancel', 'Cancel')}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
            <h2 className="text-lg font-semibold">{cancelling.number}</h2>
            <p className="text-sm text-muted-foreground">{t('compliance.register.cancelWarn', 'The number stays in the register. Issue a duplicate if a corrected copy is needed.')}</p>
            <input aria-label={t('compliance.register.cancelReason', 'Reason for cancelling (required)')}
              placeholder={t('compliance.register.cancelReason', 'Reason for cancelling (required)')}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelling(null)} className="px-4 py-2 border border-border rounded-lg text-sm">{t('close', 'Close')}</button>
              <button type="button" disabled={!cancelReason.trim()} onClick={() => void doCancel()}
                className="px-4 py-2 bg-destructive text-white rounded-lg text-sm disabled:opacity-50">
                {t('compliance.register.cancel', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
