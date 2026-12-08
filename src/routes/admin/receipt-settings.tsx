/**
 * Admin Receipt Format: the school's own receipt look (header, logo, footer,
 * terms, numbering prefix, signatory) with a live preview and a sample PDF.
 */
import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Field } from '../../components/admin/campus/campusUi'
import { btnGhost, btnPrimary, inputClass, saveBlob } from '../../components/admin/campus/campusUtils'
import { ReceiptPreview } from '../../components/admin/campus/ReceiptPreview'
import { EMPTY_RECEIPT_TEMPLATE, feeHeadsApi, type ReceiptTemplate } from '../../services/api/feeHeadsApi'
import { getApiErrorMessage } from '../../services/api/hrApi'

export const Route = createFileRoute('/admin/receipt-settings')({
  component: ReceiptSettingsPage,
})

function ReceiptSettingsPage() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const [form, setForm] = useState<ReceiptTemplate>(EMPTY_RECEIPT_TEMPLATE)
  const [logo, setLogo] = useState<File | null>(null)
  const { data } = useQuery({ queryKey: ['receipt-template'], queryFn: () => feeHeadsApi.getReceiptTemplate() })
  useEffect(() => { if (data) {setForm({ ...EMPTY_RECEIPT_TEMPLATE, ...data })} }, [data])

  const save = useMutation({
    mutationFn: () => feeHeadsApi.saveReceiptTemplate(form, logo),
    onSuccess: (saved) => {
      toast.success(t('common.saved'))
      setLogo(null)
      qc.setQueryData(['receipt-template'], saved)
    },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })

  const set = (patch: Partial<ReceiptTemplate>) => setForm((f) => ({ ...f, ...patch }))
  const download = async () => {
    try {
      saveBlob(await feeHeadsApi.sampleReceipt(form), 'sample_receipt.pdf')
    } catch (e) {
      toast.error(getApiErrorMessage(e, t('common.failed')))
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">{t('receipt.title')}</h1>
          <p className="text-muted-foreground">{t('receipt.subtitle')}</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form className="bg-white rounded-lg border border-border p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
            <Field label={t('receipt.header')} help={t('receipt.headerHelp')}>
              <textarea rows={3} className={inputClass} value={form.header_text} onChange={(e) => set({ header_text: e.target.value })} />
            </Field>
            <Field label={t('receipt.logo')} help={t('receipt.logoHelp')}>
              <input type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] ?? null)} />
            </Field>
            <Field label={t('receipt.prefix')} help={t('receipt.prefixHelp')}>
              <input maxLength={10} className={inputClass} value={form.numbering_prefix} onChange={(e) => set({ numbering_prefix: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.show_head_breakdown} onChange={(e) => set({ show_head_breakdown: e.target.checked })} />
              {t('receipt.breakdown')}
            </label>
            <Field label={t('receipt.terms')}>
              <textarea rows={3} className={inputClass} value={form.terms} onChange={(e) => set({ terms: e.target.value })} />
            </Field>
            <Field label={t('receipt.footer')}>
              <textarea rows={2} className={inputClass} value={form.footer_text} onChange={(e) => set({ footer_text: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('receipt.signatory')}><input className={inputClass} value={form.signatory_name} onChange={(e) => set({ signatory_name: e.target.value })} /></Field>
              <Field label={t('receipt.signatoryTitle')}><input className={inputClass} value={form.signatory_title} onChange={(e) => set({ signatory_title: e.target.value })} /></Field>
            </div>
            <div className="flex gap-2">
              <button type="submit" className={btnPrimary} disabled={save.isPending}>{t('common.save')}</button>
              <button type="button" className={btnGhost} onClick={download}><Download className="w-4 h-4" /> {t('receipt.download')}</button>
            </div>
          </form>
          <div>
            <h2 className="text-sm font-semibold mb-2">{t('receipt.preview')}</h2>
            <ReceiptPreview template={form} />
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
