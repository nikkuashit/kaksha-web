import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Clock, HelpCircle, Loader2, WifiOff } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { ackApi, type AckInfo, type AckState } from '../../services/api/hubApi'

type View =
  | { kind: 'loading' }
  | { kind: 'ready'; info: AckInfo }
  | { kind: 'done' }
  | { kind: 'invalid' | 'expired' | 'used' | 'error' }

/**
 * Public page behind the link in a WhatsApp / SMS alert. No login. Opening it only LOOKS the link up:
 * the school is told only when the parent presses the big button (link previews and scanners must not
 * confirm on the parent's behalf).
 */
export function AckPage({ token }: { token: string }) {
  const { t } = useTranslation('hub')
  const [view, setView] = useState<View>({ kind: 'loading' })
  const [submitting, setSubmitting] = useState(false)
  const [confirmFailed, setConfirmFailed] = useState(false)
  const inFlight = useRef(false)

  const load = useCallback(async () => {
    setView({ kind: 'loading' })
    const info = await ackApi.lookup(token)
    setView(info.state === 'ready' ? { kind: 'ready', info } : { kind: info.state })
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const confirm = async () => {
    if (inFlight.current) {return}
    inFlight.current = true
    setSubmitting(true)
    setConfirmFailed(false)
    const result: AckState = await ackApi.confirm(token)
    if (result === 'ready') {
      setView({ kind: 'done' })
    } else if (result === 'error') {
      setConfirmFailed(true)
    } else {
      setView({ kind: result })
    }
    setSubmitting(false)
    inFlight.current = false
  }

  const info = view.kind === 'ready' ? view.info : null

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col" data-testid="ack-page">
      <header className="flex items-center justify-between px-4 py-3">
        <span className="text-lg font-bold text-primary">Kaksha</span>
        <LanguageSwitcher />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pb-10" aria-live="polite">
        <div className="w-full max-w-md bg-white rounded-2xl border border-border shadow-sm p-6 sm:p-8 text-center space-y-5">
          {view.kind === 'loading' && (
            <div role="status" aria-label={t('loading')} className="py-8 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
            </div>
          )}

          {view.kind === 'ready' && (
            <>
              <h1 className="text-2xl font-bold" data-testid="ack-title">
                {info?.childFirstName ? t('ack.title', { child: info.childFirstName }) : t('ack.titleNoName')}
              </h1>
              <p className="text-muted-foreground">
                {info?.schoolName ? t('ack.bodyWithSchool', { school: info.schoolName }) : t('ack.body')}
              </p>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={submitting}
                data-testid="ack-confirm"
                className="w-full min-h-[64px] rounded-xl bg-primary text-primary-foreground text-xl font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                {submitting ? t('ack.confirming') : t('ack.confirm')}
              </button>
              {confirmFailed && (
                <p role="alert" className="text-sm text-destructive" data-testid="ack-confirm-error">{t('ack.confirmFailed')}</p>
              )}
              <p className="text-xs text-muted-foreground">{t('ack.once')}</p>
            </>
          )}

          {view.kind === 'done' && (
            <div className="space-y-3" data-testid="ack-done">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('ack.done.title')}</h1>
              <p className="text-muted-foreground">{t('ack.done.body')}</p>
            </div>
          )}

          {view.kind === 'used' && (
            <div className="space-y-3" data-testid="ack-used">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('ack.used.title')}</h1>
              <p className="text-muted-foreground">{t('ack.used.body')}</p>
            </div>
          )}

          {view.kind === 'expired' && (
            <div className="space-y-3" data-testid="ack-expired">
              <Clock className="w-14 h-14 text-amber-600 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('ack.expired.title')}</h1>
              <p className="text-muted-foreground">{t('ack.expired.body')}</p>
            </div>
          )}

          {view.kind === 'invalid' && (
            <div className="space-y-3" data-testid="ack-invalid">
              <HelpCircle className="w-14 h-14 text-slate-500 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('ack.invalid.title')}</h1>
              <p className="text-muted-foreground">{t('ack.invalid.body')}</p>
            </div>
          )}

          {view.kind === 'error' && (
            <div className="space-y-3" data-testid="ack-error">
              <WifiOff className="w-14 h-14 text-slate-500 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('ack.error.title')}</h1>
              <p className="text-muted-foreground">{t('ack.error.body')}</p>
              <button type="button" onClick={() => void load()} className="min-h-[48px] px-6 rounded-xl border border-border font-medium">
                {t('retry')}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
