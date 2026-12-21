import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { tenantsService, type FeatureKey, type Organization } from '../../services/api/tenantsApi'
import { pricingService } from '../../services/api/pricingApi'
import { QuoteBreakdown } from './QuoteBreakdown'

const MODULE_KEYS: FeatureKey[] = [
  'transport', 'hr', 'library', 'inventory', 'visitors', 'id_cards', 'report_cards',
  'communications', 'certificates', 'workflows', 'timetable', 'reports', 'notifications',
]
const CHANNEL_KEYS: FeatureKey[] = ['notify_whatsapp', 'notify_sms', 'notify_voice']

/** super_admin: a school's itemised quote, notification plan, special price and feature switches. */
export function OrganizationPricingModal({ organization, onClose }: { organization: Organization; onClose: () => void }) {
  const { t } = useTranslation('pricing')
  const queryClient = useQueryClient()
  const [savingFeature, setSavingFeature] = useState<string | null>(null)
  const [tier, setTier] = useState('none')
  const [custom, setCustom] = useState('')
  const [savingPricing, setSavingPricing] = useState(false)

  const quoteKey = ['organizationQuote', organization.id]
  const { data: quote, isLoading: quoteLoading, isError: quoteError } = useQuery({
    queryKey: quoteKey,
    queryFn: () => pricingService.getOrganizationQuote(organization.id),
  })
  const { data: tiers } = useQuery({ queryKey: ['pricingTiers'], queryFn: () => pricingService.getTiers() })

  const hasSubscription = !!organization.subscription
  const { data: featureState, isLoading: featuresLoading, isError: featuresError } = useQuery({
    queryKey: ['organizationFeatures', organization.id],
    queryFn: () => tenantsService.getOrganizationFeatures(organization.id),
    enabled: hasSubscription,
  })
  const features = (featureState?.features ?? {}) as Record<FeatureKey, boolean>
  const overrides = featureState?.overrides ?? {}

  useEffect(() => {
    if (quote) {
      setTier(quote.plan.notification_tier?.key ?? 'none')
      setCustom(quote.plan.custom_price_per_student === null ? '' : String(Number(quote.plan.custom_price_per_student)))
    }
  }, [quote])

  const customInvalid = custom.trim() !== '' && !(Number(custom) >= 0 && Number.isFinite(Number(custom)))
  const pricingDirty = !!quote && (
    tier !== (quote.plan.notification_tier?.key ?? 'none') ||
    (custom.trim() === '' ? null : Number(custom)) !== (quote.plan.custom_price_per_student === null ? null : Number(quote.plan.custom_price_per_student))
  )

  const refreshQuote = () => queryClient.invalidateQueries({ queryKey: quoteKey })

  const savePricing = async () => {
    setSavingPricing(true)
    try {
      const next = await pricingService.updateSubscriptionPricing(organization.id, {
        notification_tier: tier === 'none' ? null : tier,
        custom_price_per_student: custom.trim() === '' ? null : Number(custom),
      })
      queryClient.setQueryData(quoteKey, next)
      toast.success(t('org.pricingSaved', { name: organization.name }))
    } catch (error) {
      toast.error(t('org.pricingFailed'))
      console.error(error)
    } finally {
      setSavingPricing(false)
    }
  }

  const label = (key: FeatureKey) => t(`org.feature.${key}`)

  const toggle = async (key: FeatureKey, enabled: boolean) => {
    setSavingFeature(key)
    try {
      // The server returns the full current state: use it so later toggles never go stale.
      const next = await tenantsService.setOrganizationFeatures(organization.id, { [key]: enabled })
      queryClient.setQueryData(['organizationFeatures', organization.id], next)
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      void refreshQuote()
      toast.success(t(enabled ? 'org.featureOn' : 'org.featureOff', { label: label(key), name: organization.name }))
    } catch (error) {
      toast.error(t('org.featureFailed'))
      console.error(error)
    } finally {
      setSavingFeature(null)
    }
  }

  const reset = async (key: FeatureKey) => {
    setSavingFeature(key)
    try {
      const next = await tenantsService.setOrganizationFeatures(organization.id, { [key]: null })
      queryClient.setQueryData(['organizationFeatures', organization.id], next)
      void refreshQuote()
    } catch (error) {
      toast.error(t('org.resetFailed'))
      console.error(error)
    } finally {
      setSavingFeature(null)
    }
  }

  const row = (key: FeatureKey, disabledByParent = false) => (
    <div key={key}
      className="flex items-center justify-between px-3 py-2 border border-border rounded-lg hover:bg-muted/30 transition-colors">
      <span className="text-sm font-medium text-foreground">
        {label(key)}
        {key in overrides && (
          <span className="ml-2 text-[11px] font-normal text-amber-700">
            {t('org.customBadge')}
            <button type="button" className="ml-1 underline" disabled={savingFeature === key}
              onClick={() => void reset(key)}>{t('org.reset')}</button>
          </span>
        )}
      </span>
      <div className="flex items-center gap-2">
        {savingFeature === key && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" aria-hidden />}
        <input type="checkbox" checked={!!features[key]} disabled={savingFeature === key || disabledByParent}
          aria-label={label(key)} onChange={(e) => void toggle(key, e.target.checked)} className="w-4 h-4" />
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="org-pricing-title"
        className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 id="org-pricing-title" className="text-xl font-semibold text-foreground">{organization.name}</h2>
            <p className="text-sm text-muted-foreground">{t('org.title')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('org.close')}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors">
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <section aria-labelledby="org-pricing-h">
            <h3 id="org-pricing-h" className="text-sm font-semibold text-muted-foreground uppercase mb-3">{t('org.pricingHeading')}</h3>
            {quoteLoading ? <Loader2 className="w-5 h-5 animate-spin text-primary" aria-label={t('loading')} />
              : quoteError || !quote ? <p className="text-sm text-destructive" role="alert">{t('org.quoteError')}</p>
              : <div className="bg-muted/30 rounded-lg p-4"><QuoteBreakdown quote={quote} /></div>}
          </section>

          {quote && hasSubscription && (
            <section aria-labelledby="org-tier-h" className="space-y-3">
              <h3 id="org-tier-h" className="text-sm font-semibold text-muted-foreground uppercase">{t('org.tierHeading')}</h3>
              <div>
                <label htmlFor="org-tier" className="block text-sm font-medium mb-1">{t('org.tier')}</label>
                <select id="org-tier" value={tier} onChange={(e) => setTier(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-white">
                  <option value="none">{t('org.tierNone')}</option>
                  {(tiers ?? []).filter((x) => x.key !== 'none' && (x.active || x.key === tier)).map((x) => (
                    <option key={x.key} value={x.key}>{x.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="org-custom" className="block text-sm font-medium mb-1">{t('org.custom')}</label>
                <input id="org-custom" type="number" min={0} step="0.01" inputMode="decimal" value={custom}
                  aria-invalid={customInvalid} aria-describedby="org-custom-hint"
                  onChange={(e) => setCustom(e.target.value)} className="w-full px-3 py-2 border border-border rounded-lg" />
                <p id="org-custom-hint" className={`text-xs mt-1 ${customInvalid ? 'text-destructive' : 'text-muted-foreground'}`}
                  role={customInvalid ? 'alert' : undefined}>
                  {customInvalid ? t('org.customInvalid') : t('org.customHint')}
                </p>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => void savePricing()} disabled={!pricingDirty || customInvalid || savingPricing}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
                  {savingPricing && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                  {t('org.savePricing')}
                </button>
              </div>
            </section>
          )}

          <section aria-labelledby="org-mod-h">
            <h3 id="org-mod-h" className="text-sm font-semibold text-muted-foreground uppercase mb-3">{t('org.modulesHeading')}</h3>
            {!hasSubscription ? (
              <p className="text-sm text-muted-foreground">{t('org.noSubscription')}</p>
            ) : featuresLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" aria-label={t('loading')} />
            ) : featuresError || !featureState ? (
              <p className="text-sm text-destructive" role="alert">{t('org.featuresError')}</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">{t('org.modulesHint', { name: organization.name })}</p>
                {MODULE_KEYS.map((k) => row(k))}
                <h4 className="pt-2 text-sm font-semibold text-foreground">{t('org.channelsHeading')}</h4>
                <p className="text-xs text-muted-foreground">{t('org.channelsHint')}</p>
                <div className="space-y-2 pl-4">
                  {CHANNEL_KEYS.map((k) => row(k, !features.notifications))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
