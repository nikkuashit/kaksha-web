/**
 * UDISE+-style export with a pre-export validation screen. This is NOT an
 * official UDISE+ upload file; the notice from the API is always shown.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { complianceApi, type StatutoryProfile, type UdiseIssue } from '../../services/api/complianceApi'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'

const VALIDATION_KEY = ['udise-validation'] as const
const inputClass = 'w-full px-3 py-2 border border-border rounded-lg text-sm'
const CATEGORIES = ['general', 'sc', 'st', 'obc', 'ews', 'other'] as const
const DISABILITIES = ['none', 'visual', 'hearing', 'locomotor', 'intellectual', 'learning', 'autism', 'speech', 'multiple', 'other']

const EMPTY: StatutoryProfile = {
  social_category: '', religion: '', mother_tongue: '', disability: 'none', is_bpl: false, is_rte: false, previous_school: '',
  aadhaar_last4: '', id_consent: false, id_consent_on: null, id_consent_source: '', id_consent_withdrawn_on: null,
}
const CONSENT_SOURCES = ['admission_form', 'paper', 'other'] as const

function ProfileDialog({ issue, onClose, onSaved }: { issue: UdiseIssue; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation('common')
  const { confirm, dialog } = useConfirm()
  const [form, setForm] = useState<StatutoryProfile | null>(null)
  const { isLoading } = useQuery({
    queryKey: ['statutory-profile', issue.student_id],
    queryFn: async () => {
      const p = await complianceApi.getProfile(issue.student_id)
      setForm({ ...EMPTY, ...p })
      return p
    },
  })
  const set = <K extends keyof StatutoryProfile>(k: K, v: StatutoryProfile[K]) => form && setForm({ ...form, [k]: v })

  const save = async () => {
    if (!form) {return}
    // RTE and the withdrawal date are read-only here (RTE is recorded on the admission category).
    const { is_rte: _rte, rte_reference_no: _ref, id_consent_withdrawn_on: _withdrawn, ...payload } = form
    void _rte; void _ref; void _withdrawn
    try {
      await complianceApi.saveProfile(issue.student_id, payload)
      toast.success(t('compliance.udise.profileSaved', 'Details saved.'))
      onSaved()
    } catch (err) {
      toast.error(serverMessage(err) ?? t('compliance.udise.profileFailed', 'Could not save the details.'))
    }
  }

  const withdraw = async () => {
    const ok = await confirm({
      title: t('compliance.udise.idWithdrawTitle', 'Withdraw consent?'),
      description: t('compliance.udise.idWithdrawBody', 'The saved 4 digits will be erased. This cannot be undone.'),
      confirmLabel: t('compliance.udise.idWithdraw', 'Withdraw consent'),
      destructive: true,
    })
    if (!ok || !form) {return}
    try {
      const next = await complianceApi.saveProfile(issue.student_id, { id_consent: false })
      setForm({ ...EMPTY, ...next })
      toast.success(t('compliance.udise.idWithdrawn', 'Consent withdrawn and the digits erased.'))
    } catch (err) {
      toast.error(serverMessage(err) ?? t('compliance.udise.profileFailed', 'Could not save the details.'))
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t('compliance.udise.profileTitle', 'Statutory details')}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold">{t('compliance.udise.profileTitle', 'Statutory details')}: {issue.name}</h2>
        {isLoading || !form ? <Loader2 className="w-4 h-4 animate-spin" /> : (
          <>
            <label className="block text-sm font-medium">{t('compliance.udise.category', 'Social category')}
              <select className={inputClass} value={form.social_category} onChange={(e) => set('social_category', e.target.value as StatutoryProfile['social_category'])}>
                <option value="" />
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t('compliance.udise.religion', 'Religion')}
              <input className={inputClass} value={form.religion} onChange={(e) => set('religion', e.target.value)} />
            </label>
            <label className="block text-sm font-medium">{t('compliance.udise.motherTongue', 'Mother tongue')}
              <input className={inputClass} value={form.mother_tongue} onChange={(e) => set('mother_tongue', e.target.value)} />
            </label>
            <label className="block text-sm font-medium">{t('compliance.udise.disability', 'Disability')}
              <select className={inputClass} value={form.disability} onChange={(e) => set('disability', e.target.value)}>
                {DISABILITIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{t('compliance.udise.previousSchool', 'Previous school')}
              <input className={inputClass} value={form.previous_school} onChange={(e) => set('previous_school', e.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_bpl} onChange={(e) => set('is_bpl', e.target.checked)} /> {t('compliance.udise.bpl', 'BPL family')}
            </label>
            <p className="text-sm" data-testid="rte-readonly">
              <span className="font-medium">{t('compliance.udise.rte', 'RTE admission')}: </span>
              {form.is_rte ? t('compliance.udise.rteYes', 'Yes (reference {{ref}})', { ref: form.rte_reference_no || '-' }) : t('compliance.udise.rteNo', 'No')}
              <span className="block text-xs text-muted-foreground">{t('compliance.udise.rteHint', "Change this in the student's admission category.")}</span>
            </p>
            <fieldset className="space-y-2 rounded-lg border border-border p-3">
              <legend className="px-1 text-sm font-medium">{t('compliance.udise.idTitle', 'ID number (last 4 digits only)')}</legend>
              <p className="text-xs text-muted-foreground">{t('compliance.udise.idHelp', 'Kaksha never stores the full number. Save the last 4 digits only after the parent has agreed.')}</p>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.id_consent} onChange={(e) => set('id_consent', e.target.checked)} /> {t('compliance.udise.idConsent', 'The parent has agreed to this')}
              </label>
              {form.id_consent && (
                <>
                  <label className="block text-sm font-medium">{t('compliance.udise.idSource', 'Where was the consent taken?')}
                    <select className={inputClass} value={form.id_consent_source ?? ''} onChange={(e) => set('id_consent_source', e.target.value as StatutoryProfile['id_consent_source'])}>
                      <option value="" />
                      {CONSENT_SOURCES.map((s) => <option key={s} value={s}>{t(`compliance.udise.idSources.${s}`)}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">{t('compliance.udise.idOn', 'Consent date')}
                    <input type="date" className={inputClass} value={form.id_consent_on ?? ''} onChange={(e) => set('id_consent_on', e.target.value || null)} />
                  </label>
                  <label className="block text-sm font-medium">{t('compliance.udise.idLast4', 'Last 4 digits')}
                    <input inputMode="numeric" maxLength={4} pattern="[0-9]{4}" className={inputClass} value={form.aadhaar_last4 ?? ''}
                      onChange={(e) => set('aadhaar_last4', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                  </label>
                </>
              )}
              {form.id_consent_withdrawn_on && !form.id_consent && (
                <p className="text-xs text-muted-foreground">{t('compliance.udise.idWithdrawnOn', 'Consent withdrawn on {{date}}.', { date: form.id_consent_withdrawn_on })}</p>
              )}
              {form.id_consent && form.aadhaar_last4 && (
                <button type="button" onClick={() => void withdraw()} className="px-3 py-1.5 border border-border rounded-lg text-sm">{t('compliance.udise.idWithdraw', 'Withdraw consent')}</button>
              )}
            </fieldset>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg text-sm">{t('close', 'Close')}</button>
          <button type="button" disabled={!form} onClick={() => void save()} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
            {t('compliance.udise.saveProfile', 'Save')}
          </button>
        </div>
      </div>
      {dialog}
    </div>
  )
}

export function UdiseExport() {
  const { t } = useTranslation('common')
  const qc = useQueryClient()
  const [onlyComplete, setOnlyComplete] = useState(false)
  const [editing, setEditing] = useState<UdiseIssue | null>(null)
  const [shown, setShown] = useState(50)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: VALIDATION_KEY,
    queryFn: () => complianceApi.validateUdise(),
  })

  const download = async (file_format: 'csv' | 'xlsx') => {
    try {
      await complianceApi.downloadUdise({ file_format, only_complete: onlyComplete })
    } catch {
      toast.error(t('compliance.udise.exportFailed', 'Could not create the export.'))
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">{t('compliance.udise.title', 'UDISE+-style export')}</h1>
      <p role="note" className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-sm">
        {t('compliance.udise.notice', 'This is a UDISE+-style layout built from your Kaksha data. It is not an official UDISE+ upload file.')}
      </p>

      {isLoading ? (
        <div role="status" className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('loading', 'Loading...')}</div>
      ) : isError || !data ? (
        <div role="alert" className="flex items-center gap-3">
          {t('compliance.udise.loadFailed', 'Could not check the data.')}
          <button type="button" onClick={() => void refetch()} className="text-primary hover:underline">{t('retry', 'Try again')}</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white border border-border rounded-lg p-4"><div className="text-2xl font-bold">{data.total}</div>{t('compliance.udise.students', 'Students')}</div>
            <div className="bg-white border border-border rounded-lg p-4"><div className="text-2xl font-bold text-green-600">{data.complete}</div>{t('compliance.udise.ready', 'Ready')}</div>
            <div className="bg-white border border-border rounded-lg p-4"><div className="text-2xl font-bold text-red-600">{data.incomplete}</div>{t('compliance.udise.needFixing', 'Need fixing')}</div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyComplete} onChange={(e) => setOnlyComplete(e.target.checked)} />
              {t('compliance.udise.onlyComplete', 'Only students with complete data')}
            </label>
            <button type="button" onClick={() => void download('xlsx')} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
              <Download className="w-4 h-4" /> {t('compliance.udise.exportXlsx', 'Download Excel')}
            </button>
            <button type="button" onClick={() => void download('csv')} className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm">
              <Download className="w-4 h-4" /> {t('compliance.udise.exportCsv', 'Download CSV')}
            </button>
            <button type="button" onClick={() => void refetch()} className="px-4 py-2 border border-border rounded-lg text-sm">
              {t('compliance.udise.check', 'Check data')}
            </button>
          </div>

          {data.issues.length === 0 ? (
            <p>{t('compliance.udise.none', 'Every student has all mandatory fields.')}</p>
          ) : (
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className="p-3">{t('compliance.register.student', 'Student')}</th>
                    <th className="p-3">{t('compliance.udise.missing', 'Missing')}</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {data.issues.slice(0, shown).map((i) => (
                    <tr key={i.student_id} className="border-t border-border">
                      <td className="p-3">{i.name} ({i.admission_number}) {i.class_name} {i.section}</td>
                      <td className="p-3">{i.missing_labels.join(', ')}</td>
                      <td className="p-3 text-right">
                        <button type="button" onClick={() => setEditing(i)} className="text-primary hover:underline">{t('compliance.udise.edit', 'Fix')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.issues.length > shown && (
                <div className="p-3 text-center border-t border-border">
                  <button type="button" onClick={() => setShown((n) => n + 50)} className="text-primary hover:underline text-sm">
                    {t('compliance.udise.showMore', 'Show more')} ({data.issues.length - shown})
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {editing && (
        <ProfileDialog issue={editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); void qc.invalidateQueries({ queryKey: VALIDATION_KEY }) }} />
      )}
    </div>
  )
}
