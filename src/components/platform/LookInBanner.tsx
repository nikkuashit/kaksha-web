/** Shown on every school-console page while a company team member is inside a look-in: what, until when, and a way out. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { clearLookIn, getLookIn } from '../../lib/lookIn'
import { platformApi } from '../../services/api/platformApi'

export function LookInBanner() {
  const { t, i18n } = useTranslation('platform')
  const [session, setSession] = useState(() => getLookIn())

  // Leave on time: the server stops answering at the expiry, so the page should not pretend otherwise.
  useEffect(() => {
    if (!session) {return undefined}
    const wait = new Date(session.expires).getTime() - Date.now()
    const timer = window.setTimeout(() => { clearLookIn(); window.location.replace('/platform') }, Math.max(0, wait))
    return () => window.clearTimeout(timer)
  }, [session])

  if (!session) {return null}
  const end = async () => {
    try {
      await platformApi.endLookIn()
    } catch {
      // Offline or already expired: the server closes it at the expiry anyway, so leave regardless.
    } finally {
      clearLookIn()
      setSession(null)
      window.location.replace('/platform')
    }
  }
  const until = new Date(session.expires).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })
  return (
    <div role="status" data-testid="lookin-banner" className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-sm text-amber-950 md:px-6">
      <p className="flex min-w-0 items-center gap-2">
        <Eye className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t('lookin.banner', { school: session.name, until })}</span>
        <span className="hidden text-amber-900 sm:inline">{t('lookin.reason', { reason: session.reason })}</span>
      </p>
      <button type="button" onClick={() => void end()} className="min-h-9 rounded-lg border border-amber-400 bg-white px-3 py-1 font-medium hover:bg-amber-50">
        {t('lookin.end')}
      </button>
    </div>
  )
}
