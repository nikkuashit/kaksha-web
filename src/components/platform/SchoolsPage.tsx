/** Company console > Schools: find a school, see its plan and when its admin last signed in. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi, type SchoolFilters } from '../../services/api/platformApi'
import { ErrorLine, Field, PageHeader, Pager, card, inputClass } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

const PAGE_SIZE = 25
const STATES = ['active', 'trial', 'suspended', 'cancelled', 'expired', 'none']

export function SchoolsPage() {
  const { t, i18n } = useTranslation('platform')
  const [filters, setFilters] = useState<SchoolFilters>({})
  const [page, setPage] = useState(1)
  const { data, isError } = useQuery({
    queryKey: ['platform', 'schools', filters, page],
    queryFn: () => platformApi.schools({ ...filters, page }),
    placeholderData: (previous) => previous,
    retry: false,
  })
  const set = (patch: SchoolFilters) => { setFilters((f) => ({ ...f, ...patch })); setPage(1) }
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }) : t('schools.never'))

  return (
    <div className="space-y-5">
      <PageHeader title={t('schools.title')} subtitle={t('schools.subtitle')} />
      <div className={`${card} grid gap-3 sm:grid-cols-2`}>
        <Field id="sc-q" label={t('schools.filters.search')}><input id="sc-q" className={inputClass} value={filters.q ?? ''} onChange={(e) => set({ q: e.target.value })} /></Field>
        <Field id="sc-state" label={t('schools.filters.state')}>
          <select id="sc-state" className={inputClass} value={filters.state ?? ''} onChange={(e) => set({ state: e.target.value })}>
            <option value="">{t('schools.filters.any')}</option>
            {STATES.map((s) => <option key={s} value={s}>{t(dynamicKey(`home.schools.state.${s}`))}</option>)}
          </select>
        </Field>
      </div>
      <ErrorLine message={isError ? t('schools.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('schools.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((s) => (
          <li key={s.id} data-testid="school-row">
            <Link to="/platform/schools/$id" params={{ id: s.id }} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
              <span>
                <span className="block text-sm font-semibold text-foreground">{s.name}</span>
                <span className="block text-xs text-muted-foreground">{[s.city, s.slug].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="text-right text-xs text-muted-foreground">
                <span className="block">{s.subscription ? `${s.subscription.plan} · ${t(`home.schools.state.${s.subscription.status}`, { defaultValue: s.subscription.status })}` : t('home.schools.state.none')}</span>
                <span className="block">{t('schools.studentsCount', { count: s.students })} · {t('schools.lastAdmin', { when: when(s.last_admin_login) })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager page={page} count={data?.count ?? 0} pageSize={PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
