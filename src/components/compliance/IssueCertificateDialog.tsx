import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { academicsService } from '../../services/api/academicsApi'
import {
  complianceApi,
  FeeDuesError,
  type CertType,
  type IssuedCertificate,
} from '../../services/api/complianceApi'

interface Props {
  /** Present when issuing a duplicate copy of an existing entry. */
  duplicateOf?: IssuedCertificate | null
  onClose: () => void
  onIssued: (cert: IssuedCertificate) => void
}

const inputClass = 'w-full px-3 py-2 border border-border rounded-lg text-sm'

export function IssueCertificateDialog({ duplicateOf, onClose, onIssued }: Props) {
  const { t } = useTranslation('common')
  const [certType, setCertType] = useState<CertType>(duplicateOf?.cert_type ?? 'tc')
  const [search, setSearch] = useState('')
  const [studentId, setStudentId] = useState(duplicateOf?.student ?? '')
  const [reason, setReason] = useState(duplicateOf?.reason ?? '')
  const [lastClass, setLastClass] = useState(duplicateOf?.last_class ?? '')
  const [conduct, setConduct] = useState(duplicateOf?.conduct ?? 'Good')
  const [remarks, setRemarks] = useState('')
  const [dues, setDues] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data: found } = useQuery({
    queryKey: ['cert-student-search', search],
    queryFn: () => academicsService.getStudents({ search, status: 'active' }),
    enabled: !duplicateOf && search.trim().length >= 2,
  })

  const submit = async (acknowledge_dues: boolean) => {
    if (!studentId) {return}
    setBusy(true)
    try {
      const cert = await complianceApi.issue({
        cert_type: certType,
        student: studentId,
        reason,
        last_class: lastClass,
        conduct,
        remarks,
        acknowledge_dues,
        duplicate_of: duplicateOf?.id ?? null,
      })
      toast.success(t('compliance.register.issueDone', { number: cert.number, defaultValue: `Certificate ${cert.number} issued.` }))
      onIssued(cert)
    } catch (error) {
      if (error instanceof FeeDuesError) {
        setDues(error.dues)
      } else {
        const detail = axios.isAxiosError(error) ? JSON.stringify(error.response?.data ?? '') : ''
        toast.error(`${t('compliance.register.issueFailed', 'Could not issue the certificate.')} ${detail}`.trim())
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t('compliance.register.issue', 'Issue certificate')}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
        <h2 className="text-xl font-semibold">
          {duplicateOf ? t('compliance.register.duplicateCopy', 'Issue duplicate') : t('compliance.register.issue', 'Issue certificate')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('compliance.register.immutable', 'Issued entries cannot be edited. Cancel and issue a duplicate to correct them.')}
        </p>

        <label className="block text-sm font-medium">
          {t('compliance.register.type', 'Type')}
          <select className={inputClass} value={certType} disabled={!!duplicateOf}
            onChange={(e) => setCertType(e.target.value as CertType)}>
            <option value="tc">{t('compliance.register.tc', 'Transfer Certificate')}</option>
            <option value="cc">{t('compliance.register.cc', 'Character Certificate')}</option>
          </select>
        </label>

        {duplicateOf ? (
          <p className="text-sm"><strong>{duplicateOf.student_name}</strong> ({duplicateOf.admission_number}), {duplicateOf.number}</p>
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              {t('compliance.register.student', 'Student')}
              <input className={inputClass} value={search} placeholder={t('compliance.register.search', 'Search number or student')}
                onChange={(e) => { setSearch(e.target.value); setStudentId('') }} />
            </label>
            {found && found.results.length > 0 && (
              <select aria-label={t('compliance.register.student', 'Student')} className={inputClass} size={Math.min(5, found.results.length)}
                value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                {found.results.map((s) => (
                  <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_number})</option>
                ))}
              </select>
            )}
          </div>
        )}

        <label className="block text-sm font-medium">
          {t('compliance.register.reason', 'Reason')}
          <input className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            {t('compliance.register.lastClass', 'Last class')}
            <input className={inputClass} value={lastClass} onChange={(e) => setLastClass(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            {t('compliance.register.conduct', 'Conduct')}
            <input className={inputClass} value={conduct} onChange={(e) => setConduct(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm font-medium">
          {t('compliance.register.remarks', 'Remarks')}
          <textarea className={inputClass} rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </label>

        {dues !== null && (
          <div role="alert" className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-sm space-y-2">
            <p>{t('compliance.register.duesWarning', { amount: dues, defaultValue: `This student has unpaid fees of Rs. ${dues}. Issue anyway?` })}</p>
            <button type="button" disabled={busy} onClick={() => void submit(true)}
              className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-sm">
              {t('compliance.register.duesAck', 'Issue anyway')}
            </button>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg text-sm">
            {t('cancel', 'Cancel')}
          </button>
          <button type="button" disabled={busy || !studentId} onClick={() => void submit(false)}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50">
            {t('compliance.register.issue', 'Issue certificate')}
          </button>
        </div>
      </div>
    </div>
  )
}
