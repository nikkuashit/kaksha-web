/** Company console > Invoices: list, filter, and make a new one for a school. */
import { Link } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, platformApi, type InvoiceFilters } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { ErrorLine, Field, PageHeader, Pager, card, ghost, inputClass, primary } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

const PAGE_SIZE = 25
const STATUSES = ['pending', 'overdue', 'paid', 'cancelled']
const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900', overdue: 'bg-red-100 text-red-900', paid: 'bg-emerald-100 text-emerald-900', cancelled: 'bg-muted text-muted-foreground', draft: 'bg-muted text-muted-foreground',
}

function NewInvoice({ onDone, onCancel }: { onDone: (id: string) => void; onCancel: () => void }) {
  const { t } = useTranslation('platform')
  const [search, setSearch] = useState('')
  const [schoolId, setSchoolId] = useState('')
  const [period, setPeriod] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const { data } = useQuery({ queryKey: ['platform', 'schools', 'pick', search], queryFn: () => platformApi.schools({ q: search, page: 1 }), enabled: search.trim().length >= 2, retry: false })
  const create = useMutation({
    mutationFn: () => platformApi.createInvoice({ school_id: schoolId, ...(period ? { period } : {}) }),
    onSuccess: (inv) => { toast.success(t('invoices.created')); onDone(inv.id) },
    onError: (err) => setProblem(serverMessage(err) ?? t('invoices.failed')),
  })
  const submit = (e: FormEvent) => { e.preventDefault(); setProblem(null); create.mutate() }
  return (
    <form onSubmit={submit} className={`${card} space-y-3`} aria-labelledby="inv-new-title">
      <h2 id="inv-new-title" className="text-base font-semibold">{t('invoices.new.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('invoices.new.help')}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="in-school-q" label={t('invoices.new.findSchool')}><input id="in-school-q" className={inputClass} value={search} onChange={(e) => { setSearch(e.target.value); setSchoolId('') }} /></Field>
        <Field id="in-school" label={t('invoices.new.school')}>
          <select id="in-school" className={inputClass} value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">{t('invoices.new.choose')}</option>
            {(data?.results ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field id="in-period" label={t('invoices.new.period')} help={t('invoices.new.periodHelp')}><input id="in-period" className={inputClass} placeholder="2026-12" value={period} onChange={(e) => setPeriod(e.target.value)} /></Field>
      </div>
      <ErrorLine message={problem} />
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending || !schoolId}>{t('invoices.new.create')}</button>
        <button type="button" className={ghost} onClick={onCancel}>{t('leads.add.cancel')}</button>
      </div>
    </form>
  )
}

export function InvoicesPage() {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const [filters, setFilters] = useState<InvoiceFilters>({})
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'invoices', filters, page], queryFn: () => platformApi.invoices({ ...filters, page }),
    placeholderData: (previous) => previous, retry: false,
  })
  const set = (patch: InvoiceFilters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`

  return (
    <div className="space-y-5">
      <PageHeader title={t('invoices.title')} subtitle={t('invoices.subtitle')}
        actions={can(me, 'invoices.write') && !adding ? <button type="button" className={primary} onClick={() => setAdding(true)}>{t('invoices.new.button')}</button> : undefined} />
      {adding && <NewInvoice onCancel={() => setAdding(false)} onDone={(id) => { setAdding(false); void qc.invalidateQueries({ queryKey: ['platform', 'invoices'] }); window.location.assign(`/platform/invoices/${id}`) }} />}
      <div className={`${card} grid gap-3 sm:grid-cols-2`}>
        <Field id="iv-q" label={t('schools.filters.search')}><input id="iv-q" className={inputClass} value={filters.q ?? ''} onChange={(e) => set({ q: e.target.value })} /></Field>
        <Field id="iv-status" label={t('invoices.filters.status')}>
          <select id="iv-status" className={inputClass} value={filters.status ?? ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="">{t('leads.filters.all')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(dynamicKey(`invoices.status.${s}`))}</option>)}
          </select>
        </Field>
      </div>
      <ErrorLine message={isError ? t('invoices.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('invoices.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((i) => {
          const shown = i.overdue ? 'overdue' : i.status
          return (
            <li key={i.id} data-testid="invoice-row">
              <Link to="/platform/invoices/$id" params={{ id: i.id }} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{i.number}</span>
                  <span className="block text-xs text-muted-foreground">{i.school} · {i.period || '—'} · {t('invoices.due', { date: i.due_date })}</span>
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">{rupees(i.total)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[shown] ?? ''}`}>{t(`invoices.status.${shown}`)}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
