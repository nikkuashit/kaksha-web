/** Company console > one invoice: what was billed, GST, and the actions (paid, cancel, email, PDF). */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, platformApi, type InvoiceDetail } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { saveBlob } from '../../lib/saveFile'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const KEY = (id: string) => ['platform', 'invoice', id] as const
const METHODS = ['UPI', 'Bank transfer', 'Cash', 'Cheque', 'Card']

export function InvoicePage({ id }: { id: string }) {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const { confirm, dialog } = useConfirm()
  const writable = can(me, 'invoices.write')
  const { data: inv, isError } = useQuery({ queryKey: KEY(id), queryFn: () => platformApi.invoice(id), retry: false })
  const [paying, setPaying] = useState(false)
  const [method, setMethod] = useState(METHODS[0])
  const [ref, setRef] = useState('')
  const [paidOn, setPaidOn] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`

  const refresh = (next: InvoiceDetail) => { qc.setQueryData(KEY(id), next); void qc.invalidateQueries({ queryKey: ['platform', 'invoices'] }) }
  const pay = useMutation({
    mutationFn: () => platformApi.payInvoice(id, { payment_method: method, transaction_id: ref.trim(), ...(paidOn ? { paid_date: paidOn } : {}) }),
    onSuccess: (next) => { setProblem(null); setPaying(false); toast.success(t('invoices.paidDone')); refresh(next) },
    onError: (err) => setProblem(serverMessage(err) ?? t('invoices.failed')),
  })
  const cancel = useMutation({
    mutationFn: () => platformApi.cancelInvoice(id),
    onSuccess: (next) => { toast.success(t('invoices.cancelled')); refresh(next) },
    onError: (err) => toast.error(serverMessage(err) ?? t('invoices.failed')),
  })
  const send = useMutation({
    mutationFn: () => platformApi.sendInvoice(id),
    onSuccess: (out) => toast.success(t('invoices.sent', { count: out.sent_to })),
    onError: (err) => toast.error(serverMessage(err) ?? t('invoices.failed')),
  })
  const askCancel = async () => {
    const ok = await confirm({ title: t('invoices.cancelTitle'), description: t('invoices.cancelBody'), confirmLabel: t('invoices.cancelConfirm'), cancelLabel: t('team.confirm.cancel'), destructive: true })
    if (ok) { cancel.mutate() }
  }
  const openPdf = async () => {
    try {
      saveBlob(await platformApi.invoicePdf(id), `${inv?.number.replace(/\//g, '-') ?? 'invoice'}.pdf`, true)
    } catch {
      toast.error(t('invoices.failed'))
    }
  }

  if (isError) {return <ErrorLine message={t('invoices.loadError')} />}
  if (!inv) {return <p className="text-sm text-muted-foreground">{t('school.loading')}</p>}
  const final = inv.status === 'paid' || inv.status === 'cancelled'
  const shown = inv.overdue ? 'overdue' : inv.status
  return (
    <div className="space-y-5">
      <PageHeader title={inv.number} subtitle={`${inv.school} · ${inv.period || '—'} · ${t(`invoices.status.${shown}`)}`}
        actions={<Link to="/platform/invoices" className={ghost}>{t('invoices.back')}</Link>} />
      <section className={`${card} space-y-3`} aria-label={t('invoices.lines')}>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-left text-muted-foreground"><th className="py-1">{t('invoices.desc')}</th><th className="py-1 text-right">{t('invoices.qty')}</th><th className="py-1 text-right">{t('invoices.amount')}</th></tr></thead>
          <tbody>
            {inv.lines.filter((l) => l.kind !== 'gst' && l.kind !== 'rounding').map((l, i) => (
              <tr key={i} className="border-t border-border"><td className="py-1">{l.label}</td><td className="py-1 text-right">{Number(l.quantity)}</td><td className="py-1 text-right">{rupees(l.amount)}</td></tr>
            ))}
            <tr className="border-t border-border font-medium"><td className="py-1" colSpan={2}>{t('invoices.taxable')}</td><td className="py-1 text-right" data-testid="inv-amount">{rupees(inv.amount)}</td></tr>
            {inv.gst.map((g) => <tr key={g.label}><td className="py-1" colSpan={2}>{g.label}</td><td className="py-1 text-right" data-testid={`inv-gst-${g.label}`}>{rupees(g.amount)}</td></tr>)}
            <tr className="border-t border-border text-base font-bold"><td className="py-1" colSpan={2}>{t('invoices.total')}</td><td className="py-1 text-right" data-testid="inv-total">{rupees(inv.total)}</td></tr>
          </tbody>
        </table></div>
        <p className="text-xs text-muted-foreground">{t('invoices.dates', { date: inv.invoice_date, due: inv.due_date })}{inv.paid_date ? ` · ${t('invoices.paidOn', { date: inv.paid_date })}${inv.payment_method ? ` (${inv.payment_method}${inv.transaction_id ? `, ${inv.transaction_id}` : ''})` : ''}` : ''}</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={ghost} onClick={() => void openPdf()}>{t('invoices.pdf')}</button>
        {writable && inv.status !== 'cancelled' && <button type="button" className={ghost} disabled={send.isPending} onClick={() => send.mutate()}>{t('invoices.email')}</button>}
        {writable && !final && <button type="button" className={primary} onClick={() => setPaying(true)}>{t('invoices.markPaid')}</button>}
        {writable && !final && <button type="button" className={ghost} disabled={cancel.isPending} onClick={() => void askCancel()}>{t('invoices.cancel')}</button>}
      </div>

      {paying && writable && (
        <form className={`${card} space-y-3`} aria-labelledby="inv-pay-title" onSubmit={(e) => { e.preventDefault(); setProblem(null); pay.mutate() }}>
          <h2 id="inv-pay-title" className="text-base font-semibold">{t('invoices.payTitle')}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="ip-method" label={t('invoices.method')}>
              <select id="ip-method" className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
            </Field>
            <Field id="ip-ref" label={t('invoices.reference')}><input id="ip-ref" className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
            <Field id="ip-date" label={t('invoices.paidDate')}><input id="ip-date" type="date" className={inputClass} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></Field>
          </div>
          <ErrorLine message={problem} />
          <div className="flex gap-2">
            <button type="submit" className={primary} disabled={pay.isPending}>{t('invoices.savePayment')}</button>
            <button type="button" className={ghost} onClick={() => setPaying(false)}>{t('leads.add.cancel')}</button>
          </div>
        </form>
      )}
      {dialog}
    </div>
  )
}
