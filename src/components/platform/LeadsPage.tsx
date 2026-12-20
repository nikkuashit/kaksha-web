/** Company console > Leads: schools that may become customers. */
import { Link } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, LEAD_STATUSES, platformApi, type LeadFilters } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { ErrorLine, Field, PageHeader, Pager, card, ghost, inputClass, primary } from './platformUi'

const PAGE_SIZE = 25
const STATUS_STYLE: Record<string, string> = {
  new: 'bg-sky-100 text-sky-900', contacted: 'bg-indigo-100 text-indigo-900', demo_booked: 'bg-violet-100 text-violet-900',
  trial: 'bg-amber-100 text-amber-900', won: 'bg-emerald-100 text-emerald-900', lost: 'bg-muted text-muted-foreground',
}

function AddLead({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation('platform')
  const [form, setForm] = useState({ school_name: '', contact_name: '', phone: '', city: '', notes: '' })
  const [problem, setProblem] = useState<string | null>(null)
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const create = useMutation({
    mutationFn: () => platformApi.createLead({ ...form, source: 'call' }),
    onSuccess: () => { toast.success(t('leads.saved')); onDone() },
    onError: (err) => setProblem(serverMessage(err) ?? t('leads.failed')),
  })
  const submit = (e: FormEvent) => { e.preventDefault(); setProblem(null); create.mutate() }
  return (
    <form onSubmit={submit} className={`${card} space-y-3`} aria-labelledby="lead-add-title">
      <h2 id="lead-add-title" className="text-base font-semibold">{t('leads.add.title')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="ld-school" label={t('leads.fields.school')}><input id="ld-school" className={inputClass} value={form.school_name} onChange={(e) => set('school_name', e.target.value)} /></Field>
        <Field id="ld-contact" label={t('leads.fields.contact')}><input id="ld-contact" className={inputClass} value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></Field>
        <Field id="ld-phone" label={t('leads.fields.phone')}><input id="ld-phone" className={inputClass} inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field id="ld-city" label={t('leads.fields.city')}><input id="ld-city" className={inputClass} value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
      </div>
      <Field id="ld-notes" label={t('leads.fields.notes')}><textarea id="ld-notes" rows={2} className={inputClass} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
      <ErrorLine message={problem} />
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending || !form.school_name.trim()}>{t('leads.add.save')}</button>
        <button type="button" className={ghost} onClick={onCancel}>{t('leads.add.cancel')}</button>
      </div>
    </form>
  )
}

export function LeadsPage() {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const [filters, setFilters] = useState<LeadFilters>({ status: 'open' })
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'leads', filters, page], queryFn: () => platformApi.leads({ ...filters, page }),
    placeholderData: (previous) => previous, retry: false,
  })
  const set = (patch: LeadFilters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }
  const date = (iso: string) => new Date(iso).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })

  return (
    <div className="space-y-5">
      <PageHeader title={t('leads.title')} subtitle={t('leads.subtitle')}
        actions={can(me, 'leads.write') && !adding ? <button type="button" className={primary} onClick={() => setAdding(true)}>{t('leads.add.button')}</button> : undefined} />
      {adding && <AddLead onCancel={() => setAdding(false)} onDone={() => { setAdding(false); void qc.invalidateQueries({ queryKey: ['platform', 'leads'] }) }} />}
      <div className={`${card} grid gap-3 sm:grid-cols-4`}>
        <Field id="ls-q" label={t('leads.filters.search')}><input id="ls-q" className={inputClass} value={filters.q ?? ''} onChange={(e) => set({ q: e.target.value })} /></Field>
        <Field id="ls-status" label={t('leads.filters.status')}>
          <select id="ls-status" className={inputClass} value={filters.status ?? ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="open">{t('leads.filters.open')}</option>
            <option value="">{t('leads.filters.all')}</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{t(`leads.status.${s}`)}</option>)}
          </select>
        </Field>
        <Field id="ls-owner" label={t('leads.filters.owner')}>
          <select id="ls-owner" className={inputClass} value={filters.owner ?? ''} onChange={(e) => set({ owner: e.target.value })}>
            <option value="">{t('leads.filters.everyone')}</option>
            <option value="me">{t('leads.filters.mine')}</option>
            <option value="none">{t('leads.filters.unowned')}</option>
          </select>
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={Boolean(filters.due)} onChange={(e) => set({ due: e.target.checked ? '1' : '' })} />{t('leads.filters.due')}</label>
      </div>
      <ErrorLine message={isError ? t('leads.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('leads.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((l) => (
          <li key={l.id} data-testid="lead-row">
            <Link to="/platform/leads/$id" params={{ id: String(l.id) }} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{l.school_name}</span>
                <span className="block text-xs text-muted-foreground">{[l.contact_name, l.phone, l.city].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2 text-xs">
                {(l.alert === 'failed' || l.alert === 'off') && <span data-testid="lead-alert" className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">{t(`leads.alert.${l.alert}`)}</span>}
                {l.follow_up_due && <span className="rounded-full bg-red-600 px-2 py-0.5 font-medium text-white">{t('leads.followUpDue')}</span>}
                {l.follow_up_on && !l.follow_up_due && <span className="text-muted-foreground">{t('leads.followUp', { date: date(l.follow_up_on) })}</span>}
                <span className={`rounded-full px-2 py-0.5 font-medium ${STATUS_STYLE[l.status]}`}>{t(`leads.status.${l.status}`)}</span>
                <span className="text-muted-foreground">{l.owner ?? t('leads.unowned')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
