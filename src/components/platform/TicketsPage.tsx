/** Company console > Tickets: the support queue. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi, TICKET_PRIORITIES, TICKET_STATUSES, type TicketFilters } from '../../services/api/platformApi'
import { ErrorLine, Field, PageHeader, Pager, card, inputClass } from './platformUi'

const PAGE_SIZE = 25
const PRIORITY_STYLE: Record<string, string> = {
  urgent: 'bg-red-100 text-red-900', high: 'bg-orange-100 text-orange-900', normal: 'bg-muted text-muted-foreground', low: 'bg-muted text-muted-foreground',
}

export function TicketsPage() {
  const { t, i18n } = useTranslation('platform')
  const [filters, setFilters] = useState<TicketFilters>({ status: 'active' })
  const [page, setPage] = useState(1)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'tickets', filters, page],
    queryFn: () => platformApi.tickets({ ...filters, page }),
    placeholderData: (previous) => previous,
    retry: false,
  })
  const set = (patch: TicketFilters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }

  return (
    <div className="space-y-5">
      <PageHeader title={t('tickets.title')} subtitle={t('tickets.subtitle')} />
      <div className={`${card} grid gap-3 sm:grid-cols-4`}>
        <Field id="tk-q" label={t('tickets.filters.search')}><input id="tk-q" className={inputClass} value={filters.q ?? ''} onChange={(e) => set({ q: e.target.value })} /></Field>
        <Field id="tk-status" label={t('tickets.filters.status')}>
          <select id="tk-status" className={inputClass} value={filters.status ?? ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="active">{t('tickets.filters.active')}</option>
            <option value="">{t('tickets.filters.all')}</option>
            {TICKET_STATUSES.map((s) => <option key={s} value={s}>{t(`tickets.status.${s}`)}</option>)}
          </select>
        </Field>
        <Field id="tk-priority" label={t('tickets.filters.priority')}>
          <select id="tk-priority" className={inputClass} value={filters.priority ?? ''} onChange={(e) => set({ priority: e.target.value })}>
            <option value="">{t('tickets.filters.all')}</option>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{t(`tickets.priority.${p}`)}</option>)}
          </select>
        </Field>
        <Field id="tk-assignee" label={t('tickets.filters.assignee')}>
          <select id="tk-assignee" className={inputClass} value={filters.assignee ?? ''} onChange={(e) => set({ assignee: e.target.value })}>
            <option value="">{t('tickets.filters.everyone')}</option>
            <option value="me">{t('tickets.filters.mine')}</option>
            <option value="none">{t('tickets.filters.unassigned')}</option>
          </select>
        </Field>
      </div>
      <ErrorLine message={isError ? t('tickets.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('tickets.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((k) => (
          <li key={k.id} data-testid="ticket-row">
            <Link to="/platform/tickets/$id" params={{ id: String(k.id) }} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">{k.number} · {k.subject}</span>
                <span className="block text-xs text-muted-foreground">{k.school} · {k.requester} · {new Date(k.updated_at).toLocaleString(i18n.language)}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2 text-xs">
                {k.overdue && <span className="rounded-full bg-red-600 px-2 py-0.5 font-medium text-white">{t('tickets.overdue')}</span>}
                <span className={`rounded-full px-2 py-0.5 font-medium ${PRIORITY_STYLE[k.priority]}`}>{t(`tickets.priority.${k.priority}`)}</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{t(`tickets.status.${k.status}`)}</span>
                <span className="text-muted-foreground">{k.assignee ?? t('tickets.unassigned')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
