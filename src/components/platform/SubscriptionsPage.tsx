/** Company console > Subscriptions: each school's plan and what it would be billed this month. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi } from '../../services/api/platformApi'
import { ErrorLine, Field, PageHeader, Pager, card, inputClass } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

const PAGE_SIZE = 25
const STATES = ['active', 'trial', 'suspended', 'cancelled', 'expired']

export function SubscriptionsPage() {
  const { t, i18n } = useTranslation('platform')
  const [filters, setFilters] = useState<{ q?: string; state?: string }>({})
  const [page, setPage] = useState(1)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'subscriptions', filters, page], queryFn: () => platformApi.subscriptions({ ...filters, page }),
    placeholderData: (previous) => previous, retry: false,
  })
  const set = (patch: typeof filters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`

  return (
    <div className="space-y-5">
      <PageHeader title={t('subs.title')} subtitle={t('subs.subtitle')} />
      {data && !data.billing_enforced && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="billing-off">{t('subs.billingOff')}</p>}
      <div className={`${card} grid gap-3 sm:grid-cols-2`}>
        <Field id="sb-q" label={t('schools.filters.search')}><input id="sb-q" className={inputClass} value={filters.q ?? ''} onChange={(e) => set({ q: e.target.value })} /></Field>
        <Field id="sb-state" label={t('schools.filters.state')}>
          <select id="sb-state" className={inputClass} value={filters.state ?? ''} onChange={(e) => set({ state: e.target.value })}>
            <option value="">{t('schools.filters.any')}</option>
            {STATES.map((s) => <option key={s} value={s}>{t(dynamicKey(`home.schools.state.${s}`))}</option>)}
          </select>
        </Field>
      </div>
      <ErrorLine message={isError ? t('subs.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('schools.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((s) => (
          <li key={s.id} data-testid="sub-row" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3">
            <span className="min-w-0">
              <Link to="/platform/schools/$id" params={{ id: s.school_id }} className="block truncate text-sm font-semibold text-primary underline">{s.school}</Link>
              <span className="block text-xs text-muted-foreground">{s.plan} · {t(`home.schools.state.${s.status}`, { defaultValue: s.status })} · {t('schools.studentsCount', { count: s.students })}</span>
            </span>
            <span className="text-right text-sm">
              <span className="block font-semibold" data-testid="sub-monthly">{t('subs.perMonth', { amount: rupees(s.monthly) })}</span>
              {s.last_invoice
                ? <span className={`block text-xs ${s.last_invoice.overdue ? 'font-semibold text-red-700' : 'text-muted-foreground'}`}>{s.last_invoice.number} · {t(dynamicKey(`invoices.status.${s.last_invoice.overdue ? 'overdue' : s.last_invoice.status}`))}</span>
                : <span className="block text-xs text-muted-foreground">{t('subs.noInvoice')}</span>}
            </span>
          </li>
        ))}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
