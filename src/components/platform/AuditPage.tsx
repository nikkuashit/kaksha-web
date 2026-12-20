/** Company console > Audit: every action by the owner or the company team, newest first. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi, type AuditFilters, type AuditRow } from '../../services/api/platformApi'
import { ErrorLine, Field, PageHeader, Pager, card, inputClass } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

const PAGE_SIZE = 25
const ACTIONS = ['create', 'update', 'delete']

function Details({ row }: { row: AuditRow }) {
  const { t } = useTranslation('platform')
  const empty = Object.keys(row.before).length === 0 && Object.keys(row.after).length === 0
  if (empty) {
    return <p className="text-xs text-muted-foreground">{t('audit.noDetails')}</p>
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><p className="text-xs font-semibold text-muted-foreground">{t('audit.before')}</p><pre className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">{JSON.stringify(row.before, null, 2)}</pre></div>
      <div><p className="text-xs font-semibold text-muted-foreground">{t('audit.after')}</p><pre className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">{JSON.stringify(row.after, null, 2)}</pre></div>
    </div>
  )
}

export function AuditPage() {
  const { t, i18n } = useTranslation('platform')
  const [filters, setFilters] = useState<AuditFilters>({})
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'audit', filters, page],
    queryFn: () => platformApi.audit({ ...filters, page }),
    placeholderData: (previous) => previous,
    retry: false,
  })
  const set = (patch: AuditFilters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }

  return (
    <div className="space-y-5">
      <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
      <div className={`${card} grid gap-3 sm:grid-cols-5`}>
        <Field id="au-person" label={t('audit.filters.person')}><input id="au-person" className={inputClass} value={filters.person ?? ''} onChange={(e) => set({ person: e.target.value.trim() })} /></Field>
        <Field id="au-action" label={t('audit.filters.action')}>
          <select id="au-action" className={inputClass} value={filters.action ?? ''} onChange={(e) => set({ action: e.target.value })}>
            <option value="">{t('audit.filters.any')}</option>
            {ACTIONS.map((a) => <option key={a} value={a}>{t(dynamicKey(`audit.actions.${a}`))}</option>)}
          </select>
        </Field>
        <Field id="au-search" label={t('audit.filters.search')}><input id="au-search" className={inputClass} value={filters.search ?? ''} onChange={(e) => set({ search: e.target.value })} /></Field>
        <Field id="au-from" label={t('audit.filters.from')}><input id="au-from" type="date" className={inputClass} value={filters.date_from ?? ''} onChange={(e) => set({ date_from: e.target.value })} /></Field>
        <Field id="au-to" label={t('audit.filters.to')}><input id="au-to" type="date" className={inputClass} value={filters.date_to ?? ''} onChange={(e) => set({ date_to: e.target.value })} /></Field>
      </div>
      <ErrorLine message={isError ? t('audit.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('audit.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((r) => (
          <li key={r.id} className="rounded-xl border border-border bg-white" data-testid="audit-row">
            <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}
              className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
              <span className="text-sm">
                <span className="font-medium text-foreground">{r.person}</span>
                <span className="text-muted-foreground"> ({t(`role.${r.role}`, { defaultValue: r.role })}) </span>
                {t(`audit.actions.${r.action}`, { defaultValue: r.action })} {r.object_repr}
                {r.detail && <span className="text-muted-foreground"> · {r.detail}</span>}
              </span>
              <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString(i18n.language)}</span>
            </button>
            {open === r.id && (
              <div className="space-y-2 border-t border-border p-4">
                <p className="text-xs text-muted-foreground">{r.object_type}{r.school ? ` · ${r.school}` : ''}{r.ip_address ? ` · ${r.ip_address}` : ''}</p>
                <Details row={r} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
