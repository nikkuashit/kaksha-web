/** Company console > Settings: the owner's switch for sign-up verification codes. */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { platformApi } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'

const KEY = ['platform', 'settings'] as const
const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const ghost = 'rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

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
