import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Phone } from 'lucide-react'
import { maskPhone, telHref } from '../../lib/hubMasking'

interface Props {
  phone: string
  /** Who this number belongs to, for the button labels. */
  name?: string
  relation?: string
}

/**
 * The number is shown masked. "Reveal" is a deliberate tap (staff see full numbers only when they
 * need to call); after that it is a tel: link.
 */
export function MaskedPhone({ phone, name, relation }: Props) {
  const { t } = useTranslation('hub')
  const [revealed, setRevealed] = useState(false)
  const who = name || t('calls.guardian')
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="masked-phone">
      <span className="text-sm">
        <span className="font-medium">{who}</span>
        {relation && <span className="text-muted-foreground"> ({relation})</span>}
      </span>
      {revealed ? (
        <a
          href={telHref(phone)}
          data-testid="phone-link"
          className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg bg-emerald-600 text-white text-sm font-medium"
          aria-label={t('calls.callNumber', { name: who, number: phone })}
        >
          <Phone className="w-4 h-4" aria-hidden /> {phone}
        </a>
      ) : (
        <>
          <span className="font-mono text-sm" data-testid="phone-masked" aria-label={t('calls.hiddenNumber')}>{maskPhone(phone)}</span>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border border-border text-sm hover:bg-muted"
            aria-label={t('calls.revealFor', { name: who })}
          >
            <Eye className="w-4 h-4" aria-hidden /> {t('calls.reveal')}
          </button>
        </>
      )}
    </div>
  )
}
