import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { pricingService } from '../../services/api/pricingApi'
import { formatINR } from '../../lib/format'
import { QuoteBreakdown } from './QuoteBreakdown'

interface Props {
  students: number
  onStudentsChange: (n: number) => void
  /** Selected notification plan key; '' or 'none' = no add-on. */
  tier: string
  onTierChange: (key: string) => void
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

const rupees = (n: number | string) => formatINR(n, { decimals: true })

/** Signup "price plan" step: school size, notification plan choice and a live quote from the public pricing API. */
export function SignupPricing({ students, onStudentsChange, tier, onTierChange }: Props) {
  const { t } = useTranslation('pricing')
  const debouncedStudents = useDebounced(students, 250)
  const tierKey = tier && tier !== 'none' ? tier : null

  const { data, isError, isLoading } = useQuery({
    queryKey: ['publicPricing', debouncedStudents, tierKey],
    queryFn: () => pricingService.getPublicPricing({ students: debouncedStudents, tier: tierKey }),
    placeholderData: (prev) => prev,
    retry: 1,
  })

  const tiers = (data?.tiers ?? []).filter((x) => x.key !== 'none')

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="signup-students" className="block text-sm font-medium text-muted-foreground mb-2">
          {t('admin.preview.students')}: <span className="font-semibold text-foreground">{students}</span>
        </label>
        <input id="signup-students" type="range" min={1} max={1000} step={10} value={students}
          onChange={(e) => onStudentsChange(Number(e.target.value))} className="w-full" />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-base font-semibold text-foreground">{t('signup.title')}</legend>
        <p className="text-sm text-muted-foreground mb-2">{t('signup.intro')}</p>
        <label className="flex items-start gap-3 p-3 border border-border rounded-lg cursor-pointer has-[:checked]:border-primary">
          <input type="radio" name="notification-tier" value="none" checked={!tierKey} onChange={() => onTierChange('none')} className="mt-1" />
          <span>
            <span className="block text-sm font-medium">{t('signup.none')}</span>
            <span className="block text-xs text-muted-foreground">{t('signup.noneDesc')}</span>
          </span>
        </label>
        {tiers.map((x) => (
          <label key={x.key} className="flex items-start gap-3 p-3 border border-border rounded-lg cursor-pointer has-[:checked]:border-primary">
            <input type="radio" name="notification-tier" value={x.key} checked={tierKey === x.key}
              onChange={() => onTierChange(x.key)} className="mt-1" />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">
                {x.label} <span className="font-normal text-muted-foreground">- {t('signup.perStudent', { price: rupees(x.price_per_student_month) })}</span>
              </span>
              <span className="block text-xs text-muted-foreground">
                {t('signup.included', {
                  whatsapp: Number(x.whatsapp_included_per_student), sms: Number(x.sms_included_per_student),
                  voice: Number(x.voice_minutes_included_per_student),
                })}
              </span>
              <span className="block text-xs text-muted-foreground">
                {t('signup.overage', {
                  whatsapp: rupees(x.whatsapp_overage_rate), sms: rupees(x.sms_overage_rate),
                  voice: rupees(x.voice_overage_rate_per_minute),
                })}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="bg-muted/30 rounded-lg p-4" aria-live="polite">
        <h3 className="text-sm font-semibold mb-2">{t('signup.quoteTitle')}</h3>
        {data?.quote ? (
          <QuoteBreakdown quote={data.quote} />
        ) : isError ? (
          <p className="text-sm text-muted-foreground" role="status">{t('signup.quoteError')}</p>
        ) : isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> {t('signup.quoteLoading')}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground mt-2">{t('signup.trialFree')}</p>
      </div>
    </div>
  )
}
