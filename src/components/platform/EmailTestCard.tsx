import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { platformApi } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'

const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

/** Settings block: send a real test email and see which step (DNS, connect, TLS, login, send) works or fails. */
export function EmailTestCard() {
  const { t } = useTranslation('platform')
  const [to, setTo] = useState('')
  const test = useMutation({ mutationFn: () => platformApi.testEmail(to.trim() || undefined) })
  const result = test.data

  return (
    <section className="space-y-3 rounded-xl border border-border bg-white p-5" aria-labelledby="email-test-title">
      <h2 id="email-test-title" className="text-base font-semibold text-foreground">{t('settings.emailTest.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('settings.emailTest.body')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-foreground" htmlFor="email-test-to">
          {t('settings.emailTest.to')}
          <input id="email-test-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder={t('settings.emailTest.toHint')}
            className="mt-1 block min-h-11 w-72 max-w-full rounded-lg border border-border px-3 py-2 text-sm" />
        </label>
        <button type="button" className={primary} disabled={test.isPending} onClick={() => test.mutate()}>
          {test.isPending ? t('settings.emailTest.sending') : t('settings.emailTest.send')}
        </button>
      </div>
      {test.isError && <p role="alert" className="text-sm text-destructive">{serverMessage(test.error) ?? t('settings.emailTest.failed')}</p>}
      {result && (
        <div data-testid="email-test-result" className="space-y-2">
          <p role="status" className={`text-sm font-medium ${result.ok ? 'text-emerald-800' : 'text-destructive'}`}>
            {result.ok ? t('settings.emailTest.worked', { to: result.to }) : t('settings.emailTest.notWorking')}
          </p>
          <ol className="space-y-1">
            {result.stages.map((s) => (
              <li key={s.stage} data-testid={`stage-${s.stage}`} className="text-sm">
                <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-medium ${s.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}>
                  {s.ok ? t('settings.signup.ok') : t('settings.signup.notOk')}
                </span>
                <span className="font-medium">{t(`settings.emailTest.stage.${s.stage}`)}</span>
                <span className="block text-xs text-muted-foreground">{s.detail}</span>
              </li>
            ))}
          </ol>
          {result.ok && <p className="text-xs text-muted-foreground">{t('settings.emailTest.checkInbox')}</p>}
        </div>
      )}
    </section>
  )
}
