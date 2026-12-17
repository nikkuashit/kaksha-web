import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Phone } from 'lucide-react'
import { telHref } from '../../lib/hubMasking'

interface Props {
  /** The number as the API sent it: already masked. The real one is fetched only when Reveal is pressed. */
  phone: string
  /** Asks the API (audited) for the real number; resolves to it, or '' when there is none. */
  reveal: () => Promise<string>
  /** Who this number belongs to, for the button labels. */
  name?: string
  relation?: string
}

/**
 * The number is shown masked. "Reveal" is a deliberate tap that asks the API for the real number (and leaves an
 * audit record); after that it is a tel: link.
 */
export function MaskedPhone({ phone, reveal, name, relation }: Props) {
  const { t } = useTranslation('hub')
  const [full, setFull] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const revealed = full !== null
  const show = async () => {
    setBusy(true)
    setFailed(false)
    try {
      setFull(await reveal())
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const who = name || t('calls.guardian')
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="masked-phone">
      <span className="text-sm">
        <span className="font-medium">{who}</span>
        {relation && <span className="text-muted-foreground"> ({relation})</span>}
      </span>
      {revealed ? (
        <a
          href={telHref(full ?? '')}
          data-testid="phone-link"
          className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg bg-emerald-600 text-white text-sm font-medium"
          aria-label={t('calls.callNumber', { name: who, number: full ?? '' })}
        >
          <Phone className="w-4 h-4" aria-hidden /> {full}
        </a>
      ) : (
        <>
          <span className="font-mono text-sm" data-testid="phone-masked" aria-label={t('calls.hiddenNumber')}>{phone}</span>
          <button
            type="button"
            onClick={() => void show()}
            disabled={busy}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border border-border text-sm hover:bg-muted"
            aria-label={t('calls.revealFor', { name: who })}
          >
            <Eye className="w-4 h-4" aria-hidden /> {t('calls.reveal')}
          </button>
          {failed && <span role="alert" className="text-xs text-destructive">{t('calls.revealFailed')}</span>}
        </>
      )}
    </div>
  )
}
