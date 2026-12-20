/**
 * Admin Fee Heads: tuition / transport / uniform ... heads (GST, refundable,
 * receipt series) and the per-head collection report.
 */
import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Download, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Field } from '../../components/admin/campus/campusUi'
import { btnGhost, btnPrimary, inputClass, saveBlob } from '../../components/admin/campus/campusUtils'
import { FEE_HEAD_KINDS, feeHeadsApi, type FeeHead, type FeeHeadInput } from '../../services/api/feeHeadsApi'
import { getApiErrorMessage } from '../../services/api/hrApi'
import { formatMoney } from '../../lib/format'

export const Route = createFileRoute('/admin/fee-heads')({
  component: FeeHeadsPage,
})

const BLANK: FeeHeadInput = { name: '', code: '', kind: 'custom', gst_percent: '0', is_refundable: false, receipt_series: '', description: '' }

function FeeHeadsPage() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const [tab, setTab] = useState<'heads' | 'report'>('heads')
  const [editing, setEditing] = useState<{ id?: string; data: FeeHeadInput } | null>(null)
  const [range, setRange] = useState({ from_date: '', to_date: '' })

  const heads = useQuery({ queryKey: ['fee-heads'], queryFn: () => feeHeadsApi.list() })
  const params = { from_date: range.from_date || undefined, to_date: range.to_date || undefined }
  const report = useQuery({ queryKey: ['fee-heads', 'report', params], queryFn: () => feeHeadsApi.collectionReport(params), enabled: tab === 'report' })

  const save = useMutation({
    mutationFn: () => feeHeadsApi.save(editing!.data, editing!.id),
    onSuccess: () => {
      toast.success(t('common.saved'))
      setEditing(null)
      void qc.invalidateQueries({ queryKey: ['fee-heads'] })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  const deactivate = useMutation({
    mutationFn: (h: FeeHead) => feeHeadsApi.deactivate(h.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fee-heads'] }),
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })

  const set = (patch: FeeHeadInput) => setEditing((cur) => (cur ? { ...cur, data: { ...cur.data, ...patch } } : cur))

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">{t('feeHeads.title')}</h1>
          <p className="text-muted-foreground">{t('feeHeads.subtitle')}</p>
        </div>

        <div className="flex gap-2" role="tablist">
          {(['heads', 'report'] as const).map((id) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-lg text-sm ${tab === id ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>
              {t(id === 'heads' ? 'feeHeads.tabHeads' : 'feeHeads.tabReport')}
            </button>
          ))}
        </div>

        {tab === 'heads' && (
          <div className="space-y-4">
            <button className={btnPrimary} onClick={() => setEditing({ data: { ...BLANK } })}>
              <Plus className="w-4 h-4" /> {t('feeHeads.newHead')}
            </button>
            {editing && (
              <form
                className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
                onSubmit={(e) => { e.preventDefault(); save.mutate() }}
              >
                <Field label={t('common.name')}><input required className={inputClass} value={editing.data.name ?? ''} onChange={(e) => set({ name: e.target.value })} /></Field>
                <Field label={t('feeHeads.code')}><input required maxLength={20} className={inputClass} value={editing.data.code ?? ''} onChange={(e) => set({ code: e.target.value })} /></Field>
                <Field label={t('feeHeads.kind')}>
                  <select className={inputClass} value={editing.data.kind} onChange={(e) => set({ kind: e.target.value as FeeHead['kind'] })}>
                    {FEE_HEAD_KINDS.map((k) => <option key={k} value={k}>{t(`feeHeads.kinds.${k}`)}</option>)}
                  </select>
                </Field>
                <Field label={t('feeHeads.gst')} help={t('feeHeads.gstHelp')}>
                  <input type="number" min="0" max="100" step="0.01" className={inputClass} value={editing.data.gst_percent ?? '0'} onChange={(e) => set({ gst_percent: e.target.value })} />
                </Field>
                <Field label={t('feeHeads.series')} help={t('feeHeads.seriesHelp')}>
                  <input maxLength={10} className={inputClass} value={editing.data.receipt_series ?? ''} onChange={(e) => set({ receipt_series: e.target.value })} />
                </Field>
                <label className="flex items-center gap-2 text-sm mt-6">
                  <input type="checkbox" checked={!!editing.data.is_refundable} onChange={(e) => set({ is_refundable: e.target.checked })} />
                  {t('feeHeads.refundable')}
                </label>
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" className={btnPrimary} disabled={save.isPending}>{t('common.save')}</button>
                  <button type="button" className={btnGhost} onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                </div>
              </form>
            )}
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr><th className="p-3">{t('common.name')}</th><th className="p-3">{t('feeHeads.code')}</th><th className="p-3">{t('feeHeads.kind')}</th><th className="p-3">{t('feeHeads.gst')}</th><th className="p-3">{t('feeHeads.series')}</th><th className="p-3">{t('feeHeads.refundable')}</th><th className="p-3" /></tr>
                </thead>
                <tbody>
                  {(heads.data ?? []).map((h) => (
                    <tr key={h.id} className={`border-t border-border ${h.is_active ? '' : 'opacity-50'}`}>
                      <td className="p-3 font-medium">{h.name}</td>
                      <td className="p-3">{h.code}</td>
                      <td className="p-3">{t(`feeHeads.kinds.${h.kind}`)}</td>
                      <td className="p-3">{h.gst_percent}%</td>
                      <td className="p-3">{h.receipt_series || '-'}</td>
                      <td className="p-3">{h.is_refundable ? t('common.active') : '-'}</td>
                      <td className="p-3 text-right space-x-2">
                        <button className="text-primary" onClick={() => setEditing({ id: h.id, data: { ...h } })}>{t('common.edit')}</button>
                        {h.is_active && <button className="text-red-600" onClick={() => deactivate.mutate(h)}>{t('common.remove')}</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'report' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <Field label={t('feeHeads.from')}><input type="date" className={inputClass} value={range.from_date} onChange={(e) => setRange({ ...range, from_date: e.target.value })} /></Field>
              <Field label={t('feeHeads.to')}><input type="date" className={inputClass} value={range.to_date} onChange={(e) => setRange({ ...range, to_date: e.target.value })} /></Field>
              <button className={btnGhost} onClick={async () => saveBlob(await feeHeadsApi.exportCollectionReport(params), 'fee_head_collection.csv')}>
                <Download className="w-4 h-4" /> {t('common.export')}
              </button>
            </div>
            <div className="bg-white rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className="p-3">{t('feeHeads.tabHeads')}</th><th className="p-3 text-right">{t('feeHeads.payments')}</th>
                    <th className="p-3 text-right">{t('feeHeads.billed')}</th><th className="p-3 text-right">{t('feeHeads.collected')}</th>
                    <th className="p-3 text-right">{t('feeHeads.net')}</th><th className="p-3 text-right">{t('feeHeads.tax')}</th>
                    <th className="p-3 text-right">{t('feeHeads.outstanding')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(report.data?.results ?? []).map((r) => (
                    <tr key={r.fee_head ?? 'none'} className="border-t border-border">
                      <td className="p-3 font-medium">{r.fee_head ? r.name : t('feeHeads.unassigned')}</td>
                      <td className="p-3 text-right">{r.payments}</td>
                      <td className="p-3 text-right">{formatMoney(Number(r.billed))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(r.collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(r.net_collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(r.gst_collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(r.outstanding))}</td>
                    </tr>
                  ))}
                  {report.data && (
                    <tr className="border-t-2 border-border font-semibold">
                      <td className="p-3">{t('common.total')}</td>
                      <td className="p-3 text-right">{report.data.totals.payments}</td>
                      <td className="p-3 text-right">{formatMoney(Number(report.data.totals.billed))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(report.data.totals.collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(report.data.totals.net_collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(report.data.totals.gst_collected))}</td>
                      <td className="p-3 text-right">{formatMoney(Number(report.data.totals.outstanding))}</td>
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
