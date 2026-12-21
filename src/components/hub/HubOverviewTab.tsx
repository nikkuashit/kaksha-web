import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, Loader2, Send } from 'lucide-react'
import { useConfirm } from '../ui/confirm-dialog'
import { useHubHealth, useHubSettings, useHubUsage, useSaveHubSettings } from '../../hooks/useHub'
import { hubApi, hubErrorMessages, isTestProvider, type HubUsage, type MeteredUsageChannel } from '../../services/api/hubApi'
import { pricingService } from '../../services/api/pricingApi'
import { formatINR } from '../../lib/format'
import { Card, ErrorList, LoadError, LoadingBlock, Switch, UsageMeter } from './hubUi'
import { buttonPrimary, useFormatDateTime } from './hubHelpers'

const METERED: MeteredUsageChannel[] = ['whatsapp', 'sms', 'voice']

export function MasterSwitchCard({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const { data, isLoading, isError, refetch } = useHubSettings()
  const save = useSaveHubSettings()
  const { confirm, dialog } = useConfirm()
  const health = useHubHealth()
  const [problems, setProblems] = useState<string[]>([])

  const testMode = data ? isTestProvider(data.provider) || health.data?.testMode === true : false

  const toggle = async (next: boolean) => {
    if (!data) {return}
    setProblems([])
    const ok = await confirm({
      title: t(next ? 'overview.master.confirmOn.title' : 'overview.master.confirmOff.title'),
      description: t(next ? 'overview.master.confirmOn.body' : 'overview.master.confirmOff.body'),
      confirmLabel: t(next ? 'overview.master.confirmOn.action' : 'overview.master.confirmOff.action'),
      cancelLabel: t('cancel'),
      destructive: !next,
    })
    if (!ok) {return}
    try {
      await save.mutateAsync({ enabled: next })
      toast.success(t(next ? 'overview.master.turnedOn' : 'overview.master.turnedOff'))
    } catch (err) {
      setProblems(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])
    }
  }

  return (
    <Card title={t('overview.master.title')} subtitle={t('overview.master.subtitle')} headingId="hub-master-heading" testId="hub-master-card">
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('overview.master.loadError')} onRetry={() => void refetch()} />}
      {data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-3">
            <div>
              <p id="hub-master-label" className="font-medium">{t('overview.master.label')}</p>
              <p id="hub-master-state" className="text-sm text-muted-foreground" data-testid="hub-master-state">
                {data.enabled ? t('overview.master.on') : t('overview.master.off')}
              </p>
            </div>
            <Switch
              checked={data.enabled}
              onChange={(v) => void toggle(v)}
              labelledBy="hub-master-label"
              describedBy="hub-master-state hub-master-help"
              disabled={!canEdit || save.isPending}
              testId="hub-master-switch"
            />
          </div>
          <p id="hub-master-help" className="text-sm text-muted-foreground">{t('overview.master.help')}</p>
          {!canEdit && <p className="text-sm text-muted-foreground">{t('readOnlyNote')}</p>}
          <div className="flex flex-wrap items-center gap-2" data-testid="hub-provider">
            <span
              data-testid="hub-mode-badge"
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${testMode ? 'bg-amber-50 text-amber-900 border-amber-400' : 'bg-emerald-50 text-emerald-900 border-emerald-300'}`}
            >
              {testMode ? t('overview.mode.test') : t('overview.mode.live')}
            </span>
            <span className="text-sm text-muted-foreground">{t('overview.mode.provider', { name: data.provider })}</span>
          </div>
          {testMode && (
            <div role="note" data-testid="hub-test-warning" className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
              <p>{t('overview.mode.testWarning')}</p>
            </div>
          )}
          <ErrorList messages={problems} />
        </div>
      )}
      {dialog}
    </Card>
  )
}

export function HealthCard() {
  const { t } = useTranslation('hub')
  const fmt = useFormatDateTime()
  const { data, isLoading, isError, refetch } = useHubHealth()
  return (
    <Card title={t('overview.health.title')} subtitle={t('overview.health.subtitle')} headingId="hub-health-heading" testId="hub-health-card">
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('overview.health.loadError')} onRetry={() => void refetch()} />}
      {data && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">{t('overview.health.templates')}</dt>
            <dd className="font-semibold" data-testid="health-templates">
              {data.templates
                ? t('overview.health.templatesValue', { approved: data.templates.approved, total: data.templates.total, pending: data.templates.pending, rejected: data.templates.rejected })
                : t('overview.health.unknown')}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('overview.health.lastRun')}</dt>
            <dd className="font-semibold" data-testid="health-last-run">
              {data.lastWorkerRun ? fmt(data.lastWorkerRun) : t('overview.health.neverRun')}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('overview.health.queue')}</dt>
            <dd className="font-semibold" data-testid="health-queue">
              {data.queueDepth === null ? t('overview.health.unknown') : t('overview.health.queueValue', { count: data.queueDepth })}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('overview.health.failures')}</dt>
            <dd className={`font-semibold ${data.failures ? 'text-red-700' : ''}`} data-testid="health-failures">
              {data.failures === null ? t('overview.health.unknown') : t('overview.health.failuresValue', { count: data.failures })}
            </dd>
          </div>
        </dl>
      )}
    </Card>
  )
}

function UsageLists({ usage, quoteUsage }: {
  usage: HubUsage
  quoteUsage: Partial<Record<MeteredUsageChannel, { used: number; included: number | null; unlimited: boolean }>> | null
}) {
  const { t } = useTranslation('hub')
  const rows = METERED.map((ch) => usage.channels.find((c) => c.channel === ch)).filter((r): r is NonNullable<typeof r> => !!r)
  const cost = Number(usage.total_est_cost)
  const cap = usage.monthly_cost_cap === null ? null : Number(usage.monthly_cost_cap)
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground mb-2">{t('overview.usage.today')}</h3>
        <ul className="space-y-3">
          {rows.map((r) => (
            <UsageMeter
              key={r.channel}
              testId={`usage-today-${r.channel}`}
              label={t(`channel.${r.channel}`)}
              used={r.sent_today}
              limit={r.daily_cap}
              warnAt={usage.alert_threshold_percent}
              detail={r.daily_cap ? t('overview.usage.ofCap', { used: r.sent_today, cap: r.daily_cap }) : t('overview.usage.noCap', { used: r.sent_today })}
            />
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground mb-2">{t('overview.usage.month', { period: usage.period })}</h3>
        <ul className="space-y-3">
          {rows.map((r) => {
            const q = quoteUsage?.[r.channel]
            const included = q && !q.unlimited ? q.included : null
            return (
              <UsageMeter
                key={r.channel}
                testId={`usage-month-${r.channel}`}
                label={t(`channel.${r.channel}`)}
                used={r.count}
                limit={included}
                detail={included ? t('overview.usage.ofIncluded', { used: r.count, included }) : t('overview.usage.noAllowance', { used: r.count })}
              />
            )
          })}
          <UsageMeter
            testId="usage-cost"
            label={t('overview.usage.cost')}
            used={cost}
            limit={cap}
            warnAt={usage.alert_threshold_percent}
            detail={cap !== null ? t('overview.usage.costOf', { cost: formatINR(cost, { decimals: true }), cap: formatINR(cap) }) : t('overview.usage.costNoCap', { cost: formatINR(cost, { decimals: true }) })}
          />
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">{t('overview.usage.free')}</p>
      </div>
    </div>
  )
}

export function UsageCard() {
  const { t } = useTranslation('hub')
  const { data, isLoading, isError, refetch } = useHubUsage()
  // The plan allowance lives in the pricing quote; if it cannot be read the bars still show the caps.
  const quote = useQuery({ queryKey: ['myQuote'], queryFn: () => pricingService.getMyQuote(), retry: false })
  return (
    <Card title={t('overview.usage.title')} subtitle={t('overview.usage.subtitle')} headingId="hub-usage-heading" testId="hub-usage-card">
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('overview.usage.loadError')} onRetry={() => void refetch()} />}
      {data && <UsageLists usage={data} quoteUsage={quote.data?.usage ?? null} />}
    </Card>
  )
}

export function TestSendCard({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const [channel, setChannel] = useState<'whatsapp' | 'sms' | 'voice'>('whatsapp')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const send = async () => {
    setBusy(true)
    setResult(null)
    try {
      const out = await hubApi.testSend(channel)
      if (out.ok) {
        const text = t('overview.test.sent', { to: out.masked_to ?? '' })
        setResult({ ok: true, text })
        toast.success(text)
      } else {
        setResult({ ok: false, text: t('overview.test.failed', { code: out.error ?? '' }) })
      }
    } catch (err) {
      const body = (err as { response?: { data?: { ok?: boolean; error?: string } } })?.response?.data
      if (body && body.ok === false && body.error) {
        setResult({ ok: false, text: t('overview.test.failed', { code: body.error }) })
      } else {
        const msgs = hubErrorMessages(err)
        setResult({ ok: false, text: msgs[0] ?? t('overview.test.failedGeneric') })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={t('overview.test.title')} subtitle={t('overview.test.subtitle')} headingId="hub-test-heading" testId="hub-test-card">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div>
          <label htmlFor="hub-test-channel" className="block text-sm font-medium mb-1">{t('overview.test.channel')}</label>
          <select
            id="hub-test-channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as typeof channel)}
            disabled={!canEdit || busy}
            className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-border bg-white px-3 text-sm"
          >
            {METERED.map((c) => (
              <option key={c} value={c}>{t(`channel.${c}`)}</option>
            ))}
          </select>
        </div>
        <button type="button" className={buttonPrimary} disabled={!canEdit || busy} onClick={() => void send()} data-testid="hub-test-send">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Send className="w-4 h-4" aria-hidden />}
          {t('overview.test.button')}
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{t('overview.test.note')}</p>
      <div aria-live="polite" data-testid="hub-test-result">
        {result && (
          <p className={`text-sm flex items-center gap-2 ${result.ok ? 'text-emerald-800' : 'text-destructive'}`} role={result.ok ? 'status' : 'alert'}>
            {result.ok && <CheckCircle2 className="w-4 h-4" aria-hidden />}
            {result.text}
          </p>
        )}
      </div>
    </Card>
  )
}

export function HubOverviewTab({ canEdit }: { canEdit: boolean }) {
  return (
    <div className="space-y-6">
      <MasterSwitchCard canEdit={canEdit} />
      <HealthCard />
      <UsageCard />
      <TestSendCard canEdit={canEdit} />
    </div>
  )
}
