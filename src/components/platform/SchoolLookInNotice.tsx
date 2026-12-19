/** Shown to a SCHOOL administrator while Kaksha support is looking at their school (so it is never a secret). */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ShieldCheck } from 'lucide-react'
import { supportApi, type SchoolLookIn } from '../../services/api/supportApi'

const REFRESH_MS = 60_000

export function SchoolLookInNotice() {
  const { t, i18n } = useTranslation('platform')
  const [open, setOpen] = useState<SchoolLookIn | null>(null)

  useEffect(() => {
    let alive = true
    const check = () => {
      supportApi.lookIns().then((rows) => { if (alive) { setOpen(rows[0] ?? null) } }).catch(() => undefined)
    }
    check()
    const timer = window.setInterval(check, REFRESH_MS)
    return () => { alive = false; window.clearInterval(timer) }
  }, [])

  if (!open) {return null}
  const until = new Date(open.expires_at).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })
  return (
    <div role="status" data-testid="school-lookin-notice" className="flex items-center gap-2 border-b border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-950 md:px-6">
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
      <span>{t('lookin.schoolNotice', { who: open.by, until, reason: open.reason })}</span>
    </div>
  )
}
