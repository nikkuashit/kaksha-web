import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  pricingService, type ModulePrice, type NotificationTier, type PricingConfig, type Quote,
} from '../../services/api/pricingApi'
import { computeQuote } from '../../lib/pricingMath'
import { QuoteBreakdown } from './QuoteBreakdown'

interface Props {
  config: PricingConfig
  modules: ModulePrice[]
  tiers: NotificationTier[]
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

/**
 * What-if calculator. It asks the API for the quote (the API owns the maths); only when the API
 * cannot be reached does it fall back to the tested local helper and say so.
 */
export function PricePreview({ config, modules, tiers }: Props) {
  const { t } = useTranslation('pricing')
  const priced = useMemo(() => modules.filter((m) => m.active && !m.is_core), [modules])
  const [students, setStudents] = useState(100)
  const [selected, setSelected] = useState<Set<string> | null>(null) // null = all modules
  const [tierKey, setTierKey] = useState('none')
  const [annual, setAnnual] = useState(false)
  const [custom, setCustom] = useState('')
  const [usage, setUsage] = useState({ whatsapp: 0, sms: 0, voice: 0 })

  const keys = selected ?? new Set(priced.map((m) => m.feature_key))
  const input = useDebounced(
    {
      students,
      modules: [...keys].sort(),
      tier: tierKey === 'none' ? null : tierKey,
      custom_price_per_student: custom.trim() === '' || Number(custom) < 0 ? null : Number(custom),
      usage,
      annual,
    },
    300,
  )

  const { data, isFetching, isError } = useQuery<Quote>({
    queryKey: ['pricePreview', input, config.updated_at],
    queryFn: () => pricingService.preview(input),
    retry: false,
    placeholderData: (prev) => prev,
  })

  const local = useMemo(() => {
    if (!isError) {return null}
    const tier = tiers.find((x) => x.key === tierKey) ?? null
    return computeQuote({
      studentCount: input.students,
      config,
      modules: priced.filter((m) => input.modules.includes(m.feature_key))
        .map((m) => ({ feature_key: m.feature_key, label: m.label, price: m.price_per_student_month })),
      tier: tier && tier.key !== 'none' ? tier : null,
      usage: input.usage,
      customPricePerStudent: input.custom_price_per_student,
      annual: input.annual,
    })
  }, [isError, input, config, priced, tiers, tierKey])

  const quote = isError ? local : data
  const setStudentCount = (n: number) => setStudents(Number.isFinite(n) ? Math.min(100000, Math.max(0, Math.trunc(n))) : 0)
  const toggle = (key: string, on: boolean) => {
    const next = new Set(keys)
    if (on) {next.add(key)}
    else {next.delete(key)}
    setSelected(next)
  }

  return (
    <section className="bg-white rounded-xl border border-border p-6 space-y-4" aria-labelledby="preview-heading">
      <div>
        <h2 id="preview-heading" className="text-lg font-semibold">{t('admin.preview.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('admin.preview.intro')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="pv-students" className="block text-sm font-medium mb-1">{t('admin.preview.students')}</label>
            <div className="flex items-center gap-3">
              <input id="pv-students-range" type="range" min={0} max={2000} step={10} value={Math.min(students, 2000)}
                aria-label={t('admin.preview.students')} onChange={(e) => setStudentCount(Number(e.target.value))} className="flex-1" />
              <input id="pv-students" type="number" min={0} max={100000} value={students}
                onChange={(e) => setStudentCount(Number(e.target.value))}
                className="w-24 px-2 py-1 border border-border rounded-lg text-right" />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-medium mb-1">{t('admin.preview.modules')}</legend>
            <div className="grid grid-cols-2 gap-1">
              {priced.map((m) => (
                <label key={m.feature_key} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={keys.has(m.feature_key)}
                    onChange={(e) => toggle(m.feature_key, e.target.checked)} />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="pv-tier" className="block text-sm font-medium mb-1">{t('admin.preview.tier')}</label>
            <select id="pv-tier" value={tierKey} onChange={(e) => setTierKey(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-white">
              {tiers.filter((x) => x.active || x.key === tierKey).map((x) => (
                <option key={x.key} value={x.key}>{x.label}</option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className="text-sm font-medium mb-1">{t('admin.preview.usage')}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(['whatsapp', 'sms', 'voice'] as const).map((ch) => (
                <div key={ch}>
                  <label htmlFor={`pv-usage-${ch}`} className="block text-xs text-muted-foreground">{t(`channel.${ch}`)}</label>
                  <input id={`pv-usage-${ch}`} type="number" min={0} value={usage[ch]}
                    onChange={(e) => setUsage((u) => ({ ...u, [ch]: Math.max(0, Math.trunc(Number(e.target.value) || 0)) }))}
                    className="w-full px-2 py-1 border border-border rounded-lg text-right" />
                </div>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label htmlFor="pv-custom" className="block text-sm font-medium mb-1">{t('admin.preview.custom')}</label>
              <input id="pv-custom" type="number" min={0} step="0.01" value={custom} onChange={(e) => setCustom(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg" />
            </div>
            <label className="flex items-center gap-2 text-sm pb-2">
              <input type="checkbox" checked={annual} onChange={(e) => setAnnual(e.target.checked)} />
              {t('admin.preview.annual')}
            </label>
          </div>
        </div>

        <div aria-live="polite" aria-busy={isFetching}>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
            {t('admin.preview.result')}
            {isFetching && <Loader2 className="w-4 h-4 animate-spin" aria-label={t('admin.preview.loading')} />}
          </h3>
          {isError && <p className="mb-2 text-xs text-amber-700" role="status">{t('admin.preview.offline')}</p>}
          {quote ? <QuoteBreakdown quote={quote} /> : <p className="text-sm text-muted-foreground">{t('admin.preview.loading')}</p>}
        </div>
      </div>
    </section>
  )
}
