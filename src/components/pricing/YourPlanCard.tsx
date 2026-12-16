import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CreditCard, Loader2 } from 'lucide-react'
import { pricingService, type MeteredChannel, type OrganizationQuote } from '../../services/api/pricingApi'
import { formatINR } from '../../lib/format'
import { QuoteBreakdown } from './QuoteBreakdown'

const CHANNELS: MeteredChannel[] = ['whatsapp', 'sms', 'voice']

function UsageBar({ channel, row }: { channel: MeteredChannel; row: NonNullable<OrganizationQuote['usage']>[MeteredChannel] }) {
  const { t } = useTranslation('pricing')
  const included = row.included ?? 0
  const pct = included > 0 ? Math.min(100, Math.round((row.used / included) * 100)) : row.used > 0 ? 100 : 0
  const over = row.overage_units > 0
  const name = t(`channel.${channel}`)
  return (
    <li className="space-y-1" data-testid={`usage-${channel}`}>
      <div className="flex justify-between text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">
          {t('plan.usageOf', { used: row.used, included, unit: t(`unit.${channel}`) })}
          {over && <span className="ml-2 text-amber-700">{t('plan.usageOver', { count: row.overage_units })}</span>}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t('plan.progress', { channel: name, used: row.used, included })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className={`h-full ${over ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
      </div>
    </li>
  )
}

/** Settings > "Your plan": read-only view of the school's modules, notification plan, usage and charges. */
export function YourPlanCard() {
  const { t } = useTranslation('pricing')
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['myQuote'],
    queryFn: () => pricingService.getMyQuote(),
    retry: false,
  })

  return (
    <section className="bg-white rounded-lg border border-border p-6 space-y-5" aria-labelledby="your-plan-heading" data-testid="your-plan-card">
      <div className="flex items-center gap-2">
        <CreditCard className="w-5 h-5 text-primary" aria-hidden />
        <div>
          <h2 id="your-plan-heading" className="text-lg font-semibold text-foreground">{t('plan.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('plan.subtitle')}</p>
        </div>
      </div>

      {isLoading && (
        <div role="status" aria-label={t('loading')} className="flex justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden />
        </div>
      )}

      {isError && (
        <p className="text-sm text-destructive" role="alert">
          {t('plan.loadError')}{' '}
          <button type="button" className="underline" onClick={() => void refetch()}>{t('retry')}</button>
        </p>
      )}

      {data && (
        <>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">{t('plan.students')}</dt>
              <dd className="font-semibold" data-testid="plan-students">{data.student_count}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('plan.status')}</dt>
              <dd className="font-semibold capitalize">{data.plan.status ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('plan.tier')}</dt>
              <dd className="font-semibold" data-testid="plan-tier">{data.plan.notification_tier?.label ?? t('plan.noTier')}</dd>
            </div>
          </dl>

          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">{t('plan.modules')}</h3>
            {data.modules.filter((m) => m.enabled).length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('plan.noModules')}</p>
            ) : (
              <ul className="flex flex-wrap gap-2" data-testid="plan-modules">
                {data.modules.filter((m) => m.enabled).map((m) => (
                  <li key={m.feature_key} className="px-2.5 py-1 rounded-full bg-muted text-xs font-medium">{m.label}</li>
                ))}
              </ul>
            )}
          </div>

          {data.usage && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">{t('plan.usageTitle')}</h3>
              <ul className="space-y-3">
                {CHANNELS.map((ch) => <UsageBar key={ch} channel={ch} row={data.usage![ch]} />)}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                {t('plan.unlimited', { used: (data.usage.in_app.used + data.usage.push.used) })}{' '}
                ({t('channel.in_app')}, {t('channel.push')})
              </p>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">
              {t('plan.estimate', { period: data.period ?? '' })}
            </h3>
            {data.plan.custom_price_per_student !== null && (
              <p className="mb-2 text-sm">{t('plan.customPrice', { price: formatINR(data.plan.custom_price_per_student, { decimals: true }) })}</p>
            )}
            <QuoteBreakdown quote={data} />
          </div>
        </>
      )}
    </section>
  )
}
