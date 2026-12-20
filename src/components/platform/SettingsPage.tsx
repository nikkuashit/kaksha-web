/** Company console > Settings: the owner's switch for sign-up verification codes. */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { platformApi } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'
import { EmailTestCard } from './EmailTestCard'

const KEY = ['platform', 'settings'] as const
const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const ghost = 'rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

function BillingSwitch() {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['platform', 'billing'], queryFn: () => platformApi.billing(), retry: false })
  const [confirmed, setConfirmed] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const change = useMutation({
    mutationFn: (enforced: boolean) => platformApi.setBilling(enforced, confirmed),
    onSuccess: (next) => { setProblem(null); setConfirmed(false); toast.success(t('settings.billing.saved')); qc.setQueryData(['platform', 'billing'], next) },
    onError: (err) => setProblem(serverMessage(err) ?? t('settings.billing.failed')),
  })
  if (!data) {return null}
  const total = `₹${Number(data.monthly_total).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`
  return (
    <section className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="billing-switch-title">
      <h2 id="billing-switch-title" className="text-base font-semibold text-foreground">{t('settings.billing.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('settings.billing.body')}</p>
      <p className="text-sm font-medium text-foreground" data-testid="billing-state">{data.enforced ? t('settings.billing.on') : t('settings.billing.off')}</p>
      <p className="text-sm text-muted-foreground" data-testid="billing-preview">{t('settings.billing.preview', { paying: data.paying_schools, schools: data.schools, total })}</p>
      {!data.enforced && (
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1" />
          {t('settings.billing.confirm')}
        </label>
      )}
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      {data.enforced
        ? <button type="button" className={ghost} disabled={change.isPending} onClick={() => change.mutate(false)}>{t('settings.billing.turnOff')}</button>
        : <button type="button" className={primary} disabled={change.isPending || !confirmed} onClick={() => change.mutate(true)}>{t('settings.billing.turnOn')}</button>}
    </section>
  )
}

export function SettingsPage() {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: () => platformApi.settings(), retry: false })
  const [confirmed, setConfirmed] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const state = data?.signup_verification

  const change = useMutation({
    mutationFn: (enabled: boolean) => platformApi.setSignupVerification(enabled, confirmed),
    onSuccess: (next) => {
      setProblem(null)
      toast.success(t('settings.signup.saved'))
      qc.setQueryData(KEY, next)
    },
    onError: (err) => setProblem(serverMessage(err) ?? t('settings.signup.failed')),
  })

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('settings.title')}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t('settings.subtitle')}</p>
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('settings.loadError')}</p>}
      <BillingSwitch />
      <EmailTestCard />
      {state && (
        <section className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="signup-switch-title">
          <h2 id="signup-switch-title" className="text-base font-semibold text-foreground">{t('settings.signup.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('settings.signup.body')}</p>
          <p className="text-sm font-medium text-foreground" data-testid="signup-state">
            {state.enabled ? t('settings.signup.state.on') : t('settings.signup.state.off')}
          </p>
          {state.source === 'environment' && <p className="text-xs text-muted-foreground">{t('settings.signup.fromEnvironment')}</p>}

          <div>
            <p className="text-sm font-medium text-foreground">{t('settings.signup.checks')}</p>
            <ul className="mt-1 space-y-1">
              {state.checks.map((c) => (
                <li key={c.key} data-testid={`check-${c.key}`} className="text-sm">
                  <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-medium ${c.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}>
                    {c.ok ? t('settings.signup.ok') : t('settings.signup.notOk')}
                  </span>
                  {c.label}
                  {!c.ok && c.detail && <span className="block text-xs text-muted-foreground">{c.detail}</span>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-medium text-foreground">{t('settings.signup.smsText')}</p>
            <p className="mt-1 rounded-lg bg-muted p-3 text-sm" data-testid="sms-text">{state.sms_text}</p>
          </div>

          {!state.enabled && (
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input type="checkbox" checked={confirmed || state.sms_text_confirmed} disabled={state.sms_text_confirmed}
                onChange={(e) => setConfirmed(e.target.checked)} className="mt-1" />
              {t('settings.signup.confirm')}
            </label>
          )}
          {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
          {!state.can_enable && !state.enabled && <p className="text-xs text-muted-foreground">{t('settings.signup.notReady')}</p>}
          {state.enabled
            ? <button type="button" className={ghost} disabled={change.isPending} onClick={() => change.mutate(false)}>{change.isPending ? t('settings.signup.working') : t('settings.signup.turnOff')}</button>
            : <button type="button" className={primary} disabled={change.isPending || !state.can_enable} onClick={() => change.mutate(true)}>{change.isPending ? t('settings.signup.working') : t('settings.signup.turnOn')}</button>}
        </section>
      )}
    </div>
  )
}
