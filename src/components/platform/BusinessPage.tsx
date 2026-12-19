/** Company console > Business: recurring revenue, growth and churn for the owner. Money and counts only. */
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi } from '../../services/api/platformApi'
import { ErrorLine, PageHeader, card } from './platformUi'

export function BusinessPage() {
  const { t, i18n } = useTranslation('platform')
  const { data, isError } = useQuery({ queryKey: ['platform', 'dashboard'], queryFn: () => platformApi.dashboard(), retry: false })
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  const biggest = data ? Math.max(1, ...data.trend.map((m) => Number(m.received))) : 1
  const stat = (label: string, value: string, id: string, help?: string) => (
    <div className={card}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground" data-testid={id}>{value}</p>
      {help && <p className="mt-1 text-xs text-muted-foreground">{help}</p>}
    </div>
  )
  return (
    <div className="space-y-6">
      <PageHeader title={t('business.title')} subtitle={t('business.subtitle')} />
      <ErrorLine message={isError ? t('business.loadError') : null} />
      {data && (
        <>
          {!data.billing_enforced && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="biz-billing-off">{t('business.billingOff')}</p>}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={t('business.revenueGroup')}>
            {stat(t('business.mrr'), rupees(data.mrr), 'biz-mrr', t('business.mrrHelp'))}
            {stat(t('business.arr'), rupees(data.arr), 'biz-arr')}
            {stat(t('business.paying'), String(data.paying_schools), 'biz-paying')}
            {stat(t('business.arpa'), rupees(data.arpa), 'biz-arpa', t('business.arpaHelp'))}
          </section>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={t('business.growthGroup', { days: data.churn.window_days })}>
            {stat(t('business.new', { days: data.churn.window_days }), `${data.new.schools} · ${rupees(data.new.mrr)}`, 'biz-new')}
            {stat(t('business.churned', { days: data.churn.window_days }), `${data.churn.schools} · ${rupees(data.churn.mrr)}`, 'biz-churn', t('business.churnRate', { rate: data.churn.rate_percent }))}
            {stat(t('business.net'), rupees(data.net_new_mrr), 'biz-net')}
            {stat(t('business.trials'), String(data.trials.open), 'biz-trials', t('business.converted', { count: data.trials.converted_last_30_days }))}
          </section>
          <section className={`${card} space-y-3`} aria-labelledby="biz-trend-title">
            <h2 id="biz-trend-title" className="text-base font-semibold">{t('business.trend')}</h2>
            <ul className="space-y-2">
              {data.trend.map((m) => (
                <li key={m.month} data-testid="biz-month" className="flex items-center gap-3 text-sm">
                  <span className="w-16 shrink-0 text-muted-foreground">{m.month}</span>
                  <span className="h-3 grow rounded bg-muted" aria-hidden="true"><span className="block h-3 rounded bg-primary" style={{ width: `${Math.round((Number(m.received) / biggest) * 100)}%` }} /></span>
                  <span className="w-28 shrink-0 text-right font-medium">{rupees(m.received)}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">{t('business.trendHelp')}</p>
          </section>
        </>
      )}
    </div>
  )
}
