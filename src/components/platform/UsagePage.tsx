/** Company console > Message cost: what messages cost us per school against what we billed, so prices stay profitable. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi } from '../../services/api/platformApi'
import { ErrorLine, Field, PageHeader, card, inputClass } from './platformUi'

export function UsagePage() {
  const { t, i18n } = useTranslation('platform')
  const [period, setPeriod] = useState('')
  const { data, isError } = useQuery({ queryKey: ['platform', 'usage-cost', period], queryFn: () => platformApi.usageCost(period || undefined), retry: false })
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`
  return (
    <div className="space-y-5">
      <PageHeader title={t('usageCost.title')} subtitle={t('usageCost.subtitle')} />
      <div className={`${card} max-w-xs`}>
        <Field id="uc-period" label={t('usageCost.period')} help={t('usageCost.periodHelp')}><input id="uc-period" className={inputClass} placeholder="2026-12" value={period} onChange={(e) => setPeriod(e.target.value.trim())} /></Field>
      </div>
      <ErrorLine message={isError ? t('usageCost.loadError') : null} />
      {data && (
        <>
          <p className="text-sm text-muted-foreground" data-testid="uc-totals">{t('usageCost.totals', { period: data.period, cost: rupees(data.total_cost), billed: rupees(data.total_billed) })}</p>
          {data.results.length === 0 ? <p className="text-sm text-muted-foreground">{t('usageCost.none')}</p> : (
            <ul className="space-y-2">
              {data.results.map((r) => {
                const loss = Number(r.margin) < 0
                return (
                  <li key={r.school_id} data-testid="uc-row" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3">
                    <span className="min-w-0">
                      <Link to="/platform/schools/$id" params={{ id: r.school_id }} className="block truncate text-sm font-semibold text-primary underline">{r.school}</Link>
                      <span className="block text-xs text-muted-foreground">{Object.entries(r.by_channel).map(([c, v]) => `${c} ${v.messages}`).join(' · ')}</span>
                    </span>
                    <span className="text-right text-sm">
                      <span className="block">{t('usageCost.cost', { amount: rupees(r.cost) })} · {t('usageCost.billed', { amount: rupees(r.billed) })}</span>
                      <span className={`block text-xs font-semibold ${loss ? 'text-red-700' : 'text-emerald-700'}`} data-testid="uc-margin">{t('usageCost.margin', { amount: rupees(r.margin) })}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
