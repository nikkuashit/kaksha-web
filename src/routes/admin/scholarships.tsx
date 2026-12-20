/**
 * Admin Scholarships and RTE: scholarship definitions, awards to students
 * (which reduce unpaid fee invoices) and the per-class scholarship / RTE report.
 */
import type { TFunction } from 'i18next'
import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Download, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Field } from '../../components/admin/campus/campusUi'
import { btnGhost, btnPrimary, inputClass, saveBlob } from '../../components/admin/campus/campusUtils'
import { StudentPicker, type PickedStudent } from '../../components/admin/campus/StudentPicker'
import { welfareApi, type Award, type Scholarship, type ScholarshipInput } from '../../services/api/welfareApi'
import { feeHeadsApi } from '../../services/api/feeHeadsApi'
import { getApiErrorMessage } from '../../services/api/hrApi'
import { formatMoney } from '../../lib/format'

export const Route = createFileRoute('/admin/scholarships')({
  component: ScholarshipsPage,
})

type Tab = 'scholarships' | 'awards' | 'report'
const BLANK: ScholarshipInput = {
  name: '', sponsor: '', scholarship_type: 'percentage', value: '', applicable_fee_heads: [], valid_from: null, valid_to: null, description: '', is_active: true,
}

function describeAwardResult(a: Pick<Award, 'invoice_summary'>, t: TFunction<'campus'>): string | null {
  const s = a.invoice_summary
  if (!s) {return null}
  return t('scholarships.awardResult', { applied: s.applied_invoices ?? 0, skipped: s.skipped_paid_invoices ?? 0 })
}

function ScholarshipsPage() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('scholarships')
  const [editing, setEditing] = useState<{ id?: string; data: ScholarshipInput } | null>(null)
  const [pick, setPick] = useState<{ student: PickedStudent | null; scholarship: string; value: string; remarks: string }>({ student: null, scholarship: '', value: '', remarks: '' })

  const scholarships = useQuery({ queryKey: ['scholarships'], queryFn: () => welfareApi.listScholarships() })
  const heads = useQuery({ queryKey: ['fee-heads'], queryFn: () => feeHeadsApi.list({ is_active: true }) })
  const awards = useQuery({ queryKey: ['awards'], queryFn: () => welfareApi.listAwards(), enabled: tab === 'awards' })
  const report = useQuery({ queryKey: ['welfare-report'], queryFn: () => welfareApi.getReport(), enabled: tab === 'report' })

  const fail = (e: unknown) => toast.error(getApiErrorMessage(e, t('common.failed')))
  const saveScholarship = useMutation({
    mutationFn: () => welfareApi.saveScholarship(editing!.data, editing!.id),
    onSuccess: () => { toast.success(t('common.saved')); setEditing(null); void qc.invalidateQueries({ queryKey: ['scholarships'] }) },
    onError: fail,
  })
  const deactivate = useMutation({
    mutationFn: (s: Scholarship) => welfareApi.deactivateScholarship(s.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scholarships'] }),
    onError: fail,
  })
  const createAward = useMutation({
    mutationFn: () => welfareApi.createAward({
      student: pick.student!.id, scholarship: pick.scholarship,
      ...(pick.value ? { value: pick.value } : {}), remarks: pick.remarks,
    }),
    onSuccess: (a) => {
      toast.success(describeAwardResult(a, t) ?? t('common.saved'))
      setPick({ student: null, scholarship: '', value: '', remarks: '' })
      void qc.invalidateQueries({ queryKey: ['awards'] })
    },
    onError: fail,
  })
  const revoke = useMutation({
    mutationFn: (a: Award) => welfareApi.revokeAward(a.id),
    onSuccess: (a) => {
      const s = a.invoice_summary
      toast.success(t('scholarships.revokeResult', { removed: s?.removed_lines ?? 0, kept: s?.kept_on_paid_invoices ?? 0 }))
      void qc.invalidateQueries({ queryKey: ['awards'] })
    },
    onError: fail,
  })

  const set = (patch: ScholarshipInput) => setEditing((cur) => (cur ? { ...cur, data: { ...cur.data, ...patch } } : cur))
  const toggleHead = (id: string) => {
    const cur = editing?.data.applicable_fee_heads ?? []
    set({ applicable_fee_heads: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] })
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'scholarships', label: t('scholarships.tabScholarships') },
    { id: 'awards', label: t('scholarships.tabAwards') },
    { id: 'report', label: t('scholarships.tabReport') },
  ]

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">{t('scholarships.title')}</h1>
          <p className="text-muted-foreground">{t('scholarships.subtitle')}</p>
        </div>
        <div className="flex gap-2" role="tablist">
          {tabs.map((x) => (
            <button key={x.id} role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)}
              className={`px-4 py-2 rounded-lg text-sm ${tab === x.id ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>{x.label}</button>
          ))}
        </div>

        {tab === 'scholarships' && (
          <div className="space-y-4">
            <button className={btnPrimary} onClick={() => setEditing({ data: { ...BLANK } })}><Plus className="w-4 h-4" /> {t('scholarships.newScholarship')}</button>
            {editing && (
              <form className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                onSubmit={(e) => { e.preventDefault(); saveScholarship.mutate() }}>
                <Field label={t('common.name')}><input required className={inputClass} value={editing.data.name ?? ''} onChange={(e) => set({ name: e.target.value })} /></Field>
                <Field label={t('scholarships.sponsor')}><input className={inputClass} value={editing.data.sponsor ?? ''} onChange={(e) => set({ sponsor: e.target.value })} /></Field>
                <Field label={t('scholarships.type')}>
                  <select className={inputClass} value={editing.data.scholarship_type} onChange={(e) => set({ scholarship_type: e.target.value as Scholarship['scholarship_type'] })}>
                    <option value="percentage">{t('scholarships.percentage')}</option>
                    <option value="fixed">{t('scholarships.fixed')}</option>
                  </select>
                </Field>
                <Field label={t('scholarships.value')} help={t(editing.data.scholarship_type === 'fixed' ? 'scholarships.valueHelpFixed' : 'scholarships.valueHelpPercentage')}>
                  <input required type="number" min="0.01" step="0.01" max={editing.data.scholarship_type === 'percentage' ? 100 : undefined} className={inputClass}
                    value={editing.data.value ?? ''} onChange={(e) => set({ value: e.target.value })} />
                </Field>
                <Field label={t('scholarships.validFrom')}><input type="date" className={inputClass} value={editing.data.valid_from ?? ''} onChange={(e) => set({ valid_from: e.target.value || null })} /></Field>
                <Field label={t('scholarships.validTo')}><input type="date" className={inputClass} value={editing.data.valid_to ?? ''} onChange={(e) => set({ valid_to: e.target.value || null })} /></Field>
                <fieldset className="md:col-span-3">
                  <legend className="text-sm font-medium mb-1">{t('scholarships.heads')}</legend>
                  <p className="text-xs text-muted-foreground mb-1">{t('scholarships.allHeads')}</p>
                  <div className="flex flex-wrap gap-3">
                    {(heads.data ?? []).map((h) => (
                      <label key={h.id} className="flex items-center gap-1 text-sm">
                        <input type="checkbox" checked={(editing.data.applicable_fee_heads ?? []).includes(h.id)} onChange={() => toggleHead(h.id)} /> {h.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" className={btnPrimary} disabled={saveScholarship.isPending}>{t('common.save')}</button>
                  <button type="button" className={btnGhost} onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                </div>
              </form>
            )}
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left"><tr><th className="p-3">{t('common.name')}</th><th className="p-3">{t('scholarships.sponsor')}</th><th className="p-3">{t('scholarships.type')}</th><th className="p-3">{t('scholarships.value')}</th><th className="p-3">{t('scholarships.tabAwards')}</th><th className="p-3" /></tr></thead>
                <tbody>
                  {(scholarships.data ?? []).map((s) => (
                    <tr key={s.id} className={`border-t border-border ${s.is_active ? '' : 'opacity-50'}`}>
                      <td className="p-3 font-medium">{s.name}</td>
                      <td className="p-3">{s.sponsor || '-'}</td>
                      <td className="p-3">{t(`scholarships.${s.scholarship_type}`)}</td>
                      <td className="p-3">{s.scholarship_type === 'percentage' ? `${s.value}%` : formatMoney(s.value)}</td>
                      <td className="p-3">{s.award_count}</td>
                      <td className="p-3 text-right space-x-2">
                        <button className="text-primary" onClick={() => setEditing({ id: s.id, data: { ...s } })}>{t('common.edit')}</button>
                        {s.is_active && <button className="text-red-600" onClick={() => deactivate.mutate(s)}>{t('common.remove')}</button>}
                      </td>
                    </tr>
                  ))}
                  {scholarships.data?.length === 0 && <tr><td className="p-6 text-center text-muted-foreground" colSpan={6}>{t('scholarships.empty')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'awards' && (
          <div className="space-y-4">
            <form className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              onSubmit={(e) => { e.preventDefault(); if (pick.student && pick.scholarship) {createAward.mutate()} }}>
              <div className="md:col-span-2">
                <Field label={t('scholarships.awardTo')}>
                  {pick.student
                    ? <div className="flex items-center justify-between border border-border rounded-lg px-3 py-2 text-sm">
                        <span>{pick.student.first_name} {pick.student.last_name} ({pick.student.admission_number})</span>
                        <button type="button" className="text-red-600" onClick={() => setPick({ ...pick, student: null })}>{t('common.remove')}</button>
                      </div>
                    : <StudentPicker onPick={(s) => setPick({ ...pick, student: s })} />}
                </Field>
              </div>
              <Field label={t('scholarships.pickScholarship')}>
                <select className={inputClass} value={pick.scholarship} onChange={(e) => setPick({ ...pick, scholarship: e.target.value })}>
                  <option value="" />
                  {(scholarships.data ?? []).filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label={t('scholarships.valueOverride')}>
                <input type="number" min="0.01" step="0.01" className={inputClass} value={pick.value} onChange={(e) => setPick({ ...pick, value: e.target.value })} />
              </Field>
              <div className="md:col-span-3">
                <Field label={t('scholarships.remarks')}><input className={inputClass} value={pick.remarks} onChange={(e) => setPick({ ...pick, remarks: e.target.value })} /></Field>
              </div>
              <button type="submit" className={btnPrimary} disabled={!pick.student || !pick.scholarship || createAward.isPending}>{t('scholarships.award')}</button>
            </form>
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left"><tr><th className="p-3">{t('common.student')}</th><th className="p-3">{t('common.class')}</th><th className="p-3">{t('scholarships.tabScholarships')}</th><th className="p-3">{t('scholarships.value')}</th><th className="p-3">{t('scholarships.applied')}</th><th className="p-3">{t('scholarships.status')}</th><th className="p-3" /></tr></thead>
                <tbody>
                  {(awards.data ?? []).map((a) => (
                    <tr key={a.id} className="border-t border-border">
                      <td className="p-3">{a.student_name} <span className="text-muted-foreground">({a.admission_number})</span></td>
                      <td className="p-3">{a.grade_name || '-'}</td>
                      <td className="p-3">{a.scholarship_name}</td>
                      <td className="p-3">{a.scholarship_type === 'percentage' ? `${a.effective_value}%` : formatMoney(a.effective_value)}</td>
                      <td className="p-3">{formatMoney(a.applied_total)}</td>
                      <td className="p-3">{t(`scholarships.statusLabels.${a.status}`)}</td>
                      <td className="p-3 text-right">{a.status !== 'revoked' && <button className="text-red-600" onClick={() => revoke.mutate(a)}>{t('scholarships.revoke')}</button>}</td>
                    </tr>
                  ))}
                  {awards.data?.length === 0 && <tr><td className="p-6 text-center text-muted-foreground" colSpan={7}>{t('scholarships.emptyAwards')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'report' && (
          <div className="space-y-4">
            <button className={btnGhost} onClick={async () => saveBlob(await welfareApi.exportReport(), 'scholarship_rte_report.csv')}>
              <Download className="w-4 h-4" /> {t('common.export')}
            </button>
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className="p-3">{t('common.class')}</th><th className="p-3 text-right">{t('scholarships.report.students')}</th>
                    <th className="p-3 text-right">{t('scholarships.report.rte')}</th><th className="p-3 text-right">{t('scholarships.report.quota')}</th>
                    <th className="p-3 text-right">{t('scholarships.report.scholarshipStudents')}</th><th className="p-3 text-right">{t('scholarships.report.awards')}</th>
                    <th className="p-3 text-right">{t('scholarships.report.amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(report.data?.results ?? []).map((r) => (
                    <tr key={r.grade} className="border-t border-border">
                      <td className="p-3 font-medium">{r.grade}</td><td className="p-3 text-right">{r.students}</td>
                      <td className="p-3 text-right">{r.rte_students}</td><td className="p-3 text-right">{r.quota_students}</td>
                      <td className="p-3 text-right">{r.scholarship_students}</td><td className="p-3 text-right">{r.scholarship_awards}</td>
                      <td className="p-3 text-right">{formatMoney(r.scholarship_amount)}</td>
                    </tr>
                  ))}
                  {report.data && (
                    <tr className="border-t-2 border-border font-semibold">
                      <td className="p-3">{t('common.total')}</td><td className="p-3 text-right">{report.data.totals.students}</td>
                      <td className="p-3 text-right">{report.data.totals.rte_students}</td><td className="p-3 text-right">{report.data.totals.quota_students}</td>
                      <td className="p-3 text-right">{report.data.totals.scholarship_students}</td><td className="p-3 text-right">{report.data.totals.scholarship_awards}</td>
                      <td className="p-3 text-right">{formatMoney(report.data.totals.scholarship_amount)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
