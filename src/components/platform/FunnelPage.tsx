/** Company console > Funnel: leads by stage and how far new schools get while setting up. */
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { LEAD_STATUSES, platformApi } from '../../services/api/platformApi'
import { ErrorLine, PageHeader, card } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

function Bar({ label, value, percent, testId }: { label: string; value: number; percent: number; testId: string }) {
  return (
    <li className="space-y-1" data-testid={testId}>
      <div className="flex justify-between text-sm"><span>{label}</span><span className="font-medium">{value}</span></div>
      <div className="h-2 rounded-full bg-muted" role="presentation"><div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, percent)}%` }} /></div>
    </li>
  )
}

export function FunnelPage() {
  const { t } = useTranslation('platform')
  const { data, isError } = useQuery({ queryKey: ['platform', 'funnel'], queryFn: () => platformApi.funnel(), retry: false })
  const leads = data?.leads
  const biggest = Math.max(1, ...LEAD_STATUSES.map((s) => leads?.by_status[s] ?? 0))
  return (
    <div className="space-y-5">
      <PageHeader title={t('funnel.title')} subtitle={t('funnel.subtitle')} />
      <ErrorLine message={isError ? t('funnel.loadError') : null} />
      {leads && (
        <section className={`${card} space-y-3`} aria-labelledby="fn-leads">
          <h2 id="fn-leads" className="text-base font-semibold">{t('funnel.leads')}</h2>
          <p className="text-sm text-muted-foreground" data-testid="fn-summary">
            {t('funnel.total', { count: leads.total })}
            {leads.win_rate_percent !== null && ` · ${t('funnel.winRate', { percent: leads.win_rate_percent })}`}
            {leads.follow_ups_due > 0 && ` · ${t('funnel.followUps', { count: leads.follow_ups_due })}`}
          </p>
          <ul className="space-y-2">
            {LEAD_STATUSES.map((s) => <Bar key={s} testId={`fn-lead-${s}`} label={t(`leads.status.${s}`)} value={leads.by_status[s] ?? 0} percent={((leads.by_status[s] ?? 0) / biggest) * 100} />)}
          </ul>
        </section>
      )}
      {data && (
        <>
          <section className={`${card} space-y-3`} aria-labelledby="fn-onb">
            <h2 id="fn-onb" className="text-base font-semibold">{t('funnel.onboarding')}</h2>
            <p className="text-sm text-muted-foreground">{t('funnel.onboardingHelp')}</p>
            <ul className="space-y-2">
              {data.onboarding.map((o) => <Bar key={o.step} testId={`fn-step-${o.step}`} label={t(dynamicKey(`funnel.steps.${o.step}`))} value={o.schools} percent={o.percent} />)}
            </ul>
          </section>
          <section className={`${card} space-y-2`} aria-labelledby="fn-stuck">
            <h2 id="fn-stuck" className="text-base font-semibold">{t('funnel.stuck')}</h2>
            {data.stuck.length === 0 ? <p className="text-sm text-muted-foreground">{t('funnel.noneStuck')}</p> : (
              <ul className="divide-y divide-border" data-testid="fn-stuck-list">
                {data.stuck.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                    <Link to="/platform/schools/$id" params={{ id: s.id }} className="font-medium text-primary underline">{s.name}</Link>
                    <span className="text-muted-foreground">{s.city} · {t('funnel.days', { count: s.days })}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
