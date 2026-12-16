import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Loader2, Tags } from 'lucide-react'
import { toast } from 'sonner'
import {
  pricingService, type ModulePrice, type NotificationTier, type PricingConfig, type RoundingRule,
} from '../../services/api/pricingApi'
import {
  CONFIG_RULES, MODULE_PRICE_RULE, TIER_RULES, fractionToPercent, isValidTierKey, percentToFraction,
  validateFields, validateNumber, type NumberRule, type PriceError,
} from '../../lib/pricingValidation'
import { ErrorState } from '../ui/error-state'
import { ConfirmDialog } from './ConfirmDialog'
import { PricePreview } from './PricePreview'

type Draft = Record<string, string>
const ROUNDING: RoundingRule[] = ['none', 'nearest_rupee', 'up_rupee']
const inputCls = 'w-full px-2 py-1.5 border border-border rounded-lg text-right disabled:bg-muted/40'

function Field({ id, label, value, error, onChange, disabled, hint, step = '0.01' }: {
  id: string; label: string; value: string; error?: string | null; disabled: boolean; hint?: string; step?: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1">{label}</label>
      <input id={id} type="number" inputMode="decimal" min={0} step={step} value={value} disabled={disabled}
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)} className={inputCls} />
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted-foreground mt-1">{hint}</p>}
      {error && <p id={`${id}-err`} className="text-xs text-destructive mt-1" role="alert">{error}</p>}
    </div>
  )
}

function useErrorText() {
  const { t } = useTranslation('pricing')
  return (e: PriceError | undefined, max?: number) => {
    if (!e) {return null}
    return e === 'percent' ? t('admin.error.percent', { max: max ?? 100 }) : t(`admin.error.${e}`)
  }
}

const configToDraft = (c: PricingConfig): Draft => ({
  base_price_per_student_month: String(Number(c.base_price_per_student_month)),
  gst_rate_percent: fractionToPercent(c.gst_rate),
  gst_cap: c.gst_cap === null ? '' : String(Number(c.gst_cap)),
  minimum_monthly: String(Number(c.minimum_monthly)),
  annual_discount_percent: String(Number(c.annual_discount_percent)),
  rounding: c.rounding,
})

function ConfigSection({ config, readOnly }: { config: PricingConfig; readOnly: boolean }) {
  const { t } = useTranslation('pricing')
  const errText = useErrorText()
  const qc = useQueryClient()
  const [draft, setDraft] = useState<Draft>(() => configToDraft(config))
  const [confirming, setConfirming] = useState(false)
  useEffect(() => setDraft(configToDraft(config)), [config])

  const errors = validateFields(draft, CONFIG_RULES)
  const dirty = JSON.stringify(draft) !== JSON.stringify(configToDraft(config))
  const save = useMutation({
    mutationFn: () => pricingService.updateConfig({
      base_price_per_student_month: Number(draft.base_price_per_student_month),
      gst_rate: percentToFraction(draft.gst_rate_percent),
      gst_cap: draft.gst_cap.trim() === '' ? null : Number(draft.gst_cap),
      minimum_monthly: Number(draft.minimum_monthly),
      annual_discount_percent: Number(draft.annual_discount_percent),
      rounding: draft.rounding as RoundingRule,
    }),
    onSuccess: () => { toast.success(t('admin.saved')); void qc.invalidateQueries({ queryKey: ['pricingConfig'] }) },
    onError: () => toast.error(t('admin.saveFailed')),
    onSettled: () => setConfirming(false),
  })
  const set = (k: string) => (v: string) => setDraft((d) => ({ ...d, [k]: v }))
  const e = (k: keyof typeof CONFIG_RULES) => errText(errors[k], CONFIG_RULES[k].max)

  return (
    <section className="bg-white rounded-xl border border-border p-6 space-y-4" aria-labelledby="cfg-heading">
      <h2 id="cfg-heading" className="text-lg font-semibold">{t('admin.config.title')}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field id="cfg-base" label={t('admin.config.basePrice')} value={draft.base_price_per_student_month} disabled={readOnly}
          error={e('base_price_per_student_month')} onChange={set('base_price_per_student_month')} />
        <Field id="cfg-gst" label={t('admin.config.gstRate')} value={draft.gst_rate_percent} disabled={readOnly}
          error={e('gst_rate_percent')} onChange={set('gst_rate_percent')} />
        <Field id="cfg-cap" label={t('admin.config.gstCap')} value={draft.gst_cap} disabled={readOnly}
          hint={t('admin.config.gstCapHint')} error={e('gst_cap')} onChange={set('gst_cap')} />
        <Field id="cfg-min" label={t('admin.config.minimum')} value={draft.minimum_monthly} disabled={readOnly}
          error={e('minimum_monthly')} onChange={set('minimum_monthly')} />
        <Field id="cfg-discount" label={t('admin.config.discount')} value={draft.annual_discount_percent} disabled={readOnly}
          error={e('annual_discount_percent')} onChange={set('annual_discount_percent')} />
        <div>
          <label htmlFor="cfg-rounding" className="block text-sm font-medium mb-1">{t('admin.config.rounding')}</label>
          <select id="cfg-rounding" value={draft.rounding} disabled={readOnly} onChange={(ev) => set('rounding')(ev.target.value)}
            className="w-full px-2 py-1.5 border border-border rounded-lg bg-white disabled:bg-muted/40">
            {ROUNDING.map((r) => <option key={r} value={r}>{t(`admin.config.rounding_${r}`)}</option>)}
          </select>
        </div>
      </div>
      {!readOnly && (
        <SaveBar dirty={dirty} invalid={Object.keys(errors).length > 0} busy={save.isPending} onSave={() => setConfirming(true)} />
      )}
      {config.updated_by_name && <p className="text-xs text-muted-foreground">{t('admin.lastUpdated', { name: config.updated_by_name })}</p>}
      {confirming && <SaveConfirm busy={save.isPending} onConfirm={() => save.mutate()} onCancel={() => setConfirming(false)} />}
    </section>
  )
}

function SaveBar({ dirty, invalid, busy, onSave }: { dirty: boolean; invalid: boolean; busy: boolean; onSave: () => void }) {
  const { t } = useTranslation('pricing')
  return (
    <div className="flex justify-end">
      <button type="button" onClick={onSave} disabled={!dirty || invalid || busy}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
        {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
        {busy ? t('admin.saving') : t('admin.save')}
      </button>
    </div>
  )
}

function SaveConfirm({ busy, onConfirm, onCancel }: { busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const { t } = useTranslation('pricing')
  return (
    <ConfirmDialog title={t('admin.confirm.title')} body={t('admin.confirm.body')} confirmLabel={t('admin.confirm.yes')}
      cancelLabel={t('admin.confirm.no')} busy={busy} onConfirm={onConfirm} onCancel={onCancel} />
  )
}

// ---------------------------------------------------------------- modules

interface ModuleDraft { price: string; active: boolean; is_core: boolean }
const moduleDrafts = (rows: ModulePrice[]): Record<string, ModuleDraft> =>
  Object.fromEntries(rows.map((m) => [m.id, { price: String(Number(m.price_per_student_month)), active: m.active, is_core: m.is_core }]))

function ModulesSection({ modules, readOnly }: { modules: ModulePrice[]; readOnly: boolean }) {
  const { t } = useTranslation('pricing')
  const errText = useErrorText()
  const qc = useQueryClient()
  const [draft, setDraft] = useState(() => moduleDrafts(modules))
  const [confirming, setConfirming] = useState(false)
  useEffect(() => setDraft(moduleDrafts(modules)), [modules])

  const changed = modules.filter((m) => {
    const d = draft[m.id]
    return d && (Number(d.price) !== Number(m.price_per_student_month) || d.active !== m.active || d.is_core !== m.is_core)
  })
  const errors = Object.fromEntries(modules.map((m) => [m.id, validateNumber(draft[m.id]?.price ?? '', MODULE_PRICE_RULE)]))
  const invalid = changed.some((m) => errors[m.id])
  const save = useMutation({
    mutationFn: () => Promise.all(changed.map((m) => pricingService.updateModule(m.id, {
      price_per_student_month: Number(draft[m.id].price), active: draft[m.id].active, is_core: draft[m.id].is_core,
    }))),
    onSuccess: () => { toast.success(t('admin.saved')); void qc.invalidateQueries({ queryKey: ['pricingModules'] }) },
    onError: () => toast.error(t('admin.saveFailed')),
    onSettled: () => setConfirming(false),
  })
  const patch = (id: string, p: Partial<ModuleDraft>) => setDraft((d) => ({ ...d, [id]: { ...d[id], ...p } }))

  return (
    <section className="bg-white rounded-xl border border-border p-6 space-y-4" aria-labelledby="mod-heading">
      <div>
        <h2 id="mod-heading" className="text-lg font-semibold">{t('admin.modules.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('admin.modules.hint')}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('admin.modules.caption')}</caption>
          <thead className="bg-muted/30">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-semibold">{t('admin.modules.module')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('admin.modules.price')}</th>
              <th scope="col" className="px-3 py-2 text-center font-semibold">{t('admin.modules.core')}</th>
              <th scope="col" className="px-3 py-2 text-center font-semibold">{t('admin.modules.active')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {modules.map((m) => {
              const d = draft[m.id] ?? { price: '', active: m.active, is_core: m.is_core }
              const err = errText(errors[m.id], MODULE_PRICE_RULE.max)
              return (
                <tr key={m.id}>
                  <th scope="row" className="px-3 py-2 text-left font-medium">{m.label}</th>
                  <td className="px-3 py-2">
                    <input type="number" min={0} step="0.01" inputMode="decimal" value={d.price}
                      disabled={readOnly || d.is_core} aria-label={`${m.label}: ${t('admin.modules.price')}`}
                      aria-invalid={!!err} aria-describedby={err ? `mod-${m.id}-err` : undefined}
                      onChange={(e) => patch(m.id, { price: e.target.value })} className={`${inputCls} max-w-[8rem] ml-auto block`} />
                    {err && <p id={`mod-${m.id}-err`} className="text-xs text-destructive text-right mt-1" role="alert">{err}</p>}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={d.is_core} disabled={readOnly} aria-label={`${m.label}: ${t('admin.modules.core')}`}
                      onChange={(e) => patch(m.id, { is_core: e.target.checked })} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={d.active} disabled={readOnly} aria-label={`${m.label}: ${t('admin.modules.active')}`}
                      onChange={(e) => patch(m.id, { active: e.target.checked })} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!readOnly && <SaveBar dirty={changed.length > 0} invalid={invalid} busy={save.isPending} onSave={() => setConfirming(true)} />}
      {confirming && <SaveConfirm busy={save.isPending} onConfirm={() => save.mutate()} onCancel={() => setConfirming(false)} />}
    </section>
  )
}

// ---------------------------------------------------------------- tiers

const TIER_FIELDS = [
  ['price_per_student_month', 'price'],
  ['whatsapp_included_per_student', 'whatsappIncl'],
  ['sms_included_per_student', 'smsIncl'],
  ['voice_minutes_included_per_student', 'voiceIncl'],
  ['whatsapp_overage_rate', 'whatsappRate'],
  ['sms_overage_rate', 'smsRate'],
  ['voice_overage_rate_per_minute', 'voiceRate'],
] as const

interface TierDraft extends Record<string, string> { active: string }
const tierDraft = (x: NotificationTier): TierDraft => ({
  label: x.label,
  active: x.active ? '1' : '',
  ...Object.fromEntries(TIER_FIELDS.map(([f]) => [f, String(Number(x[f]))])),
})

function TiersSection({ tiers, readOnly }: { tiers: NotificationTier[]; readOnly: boolean }) {
  const { t } = useTranslation('pricing')
  const errText = useErrorText()
  const qc = useQueryClient()
  const [draft, setDraft] = useState<Record<string, TierDraft>>(() => Object.fromEntries(tiers.map((x) => [x.id, tierDraft(x)])))
  const [confirming, setConfirming] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [newLabel, setNewLabel] = useState('')
  useEffect(() => setDraft(Object.fromEntries(tiers.map((x) => [x.id, tierDraft(x)]))), [tiers])

  const changed = tiers.filter((x) => draft[x.id] && JSON.stringify(draft[x.id]) !== JSON.stringify(tierDraft(x)))
  const rules = TIER_RULES as unknown as Record<string, NumberRule>
  const errors = Object.fromEntries(tiers.map((x) => [x.id, validateFields(draft[x.id] ?? {}, rules)]))
  const labelEmpty = (id: string) => (draft[id]?.label ?? '').trim() === ''
  const invalid = changed.some((x) => Object.keys(errors[x.id]).length > 0 || labelEmpty(x.id))

  const save = useMutation({
    mutationFn: () => Promise.all(changed.map((x) => {
      const d = draft[x.id]
      return pricingService.updateTier(x.id, {
        label: d.label.trim(), active: !!d.active,
        ...Object.fromEntries(TIER_FIELDS.map(([f]) => [f, Number(d[f])])),
      })
    })),
    onSuccess: () => { toast.success(t('admin.saved')); void qc.invalidateQueries({ queryKey: ['pricingTiers'] }) },
    onError: () => toast.error(t('admin.saveFailed')),
    onSettled: () => setConfirming(false),
  })
  const add = useMutation({
    mutationFn: () => pricingService.createTier({
      key: newKey.trim(), label: newLabel.trim(), sort_order: (tiers.length + 1) * 10, active: true,
      price_per_student_month: 0, whatsapp_included_per_student: 0, sms_included_per_student: 0,
      voice_minutes_included_per_student: 0, whatsapp_overage_rate: 0, sms_overage_rate: 0, voice_overage_rate_per_minute: 0,
    }),
    onSuccess: () => { setNewKey(''); setNewLabel(''); toast.success(t('admin.saved')); void qc.invalidateQueries({ queryKey: ['pricingTiers'] }) },
    onError: () => toast.error(t('admin.saveFailed')),
  })
  const set = (id: string, f: string, v: string) => setDraft((d) => ({ ...d, [id]: { ...d[id], [f]: v } }))
  const keyOk = isValidTierKey(newKey.trim())

  return (
    <section className="bg-white rounded-xl border border-border p-6 space-y-4" aria-labelledby="tier-heading">
      <div>
        <h2 id="tier-heading" className="text-lg font-semibold">{t('admin.tiers.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('admin.tiers.intro')}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[56rem]">
          <caption className="sr-only">{t('admin.tiers.caption')}</caption>
          <thead className="bg-muted/30">
            <tr>
              <th scope="col" className="px-2 py-2 text-left font-semibold">{t('admin.tiers.name')}</th>
              {TIER_FIELDS.map(([f, k]) => (
                <th key={f} scope="col" className="px-2 py-2 text-right font-semibold">{t(`admin.tiers.${k}`)}</th>
              ))}
              <th scope="col" className="px-2 py-2 text-center font-semibold">{t('admin.tiers.active')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tiers.map((x) => {
              const d = draft[x.id]
              if (!d) {return null}
              const isNone = x.key === 'none'
              return (
                <tr key={x.id}>
                  <th scope="row" className="px-2 py-2 text-left font-medium">
                    <input value={d.label} disabled={readOnly} aria-label={`${x.key}: ${t('admin.tiers.name')}`}
                      aria-invalid={labelEmpty(x.id)} onChange={(e) => set(x.id, 'label', e.target.value)}
                      className="w-full px-2 py-1.5 border border-border rounded-lg disabled:bg-muted/40" />
                    <span className="block text-xs font-normal text-muted-foreground">{x.key}</span>
                    {labelEmpty(x.id) && <span className="block text-xs text-destructive" role="alert">{t('admin.error.label')}</span>}
                  </th>
                  {TIER_FIELDS.map(([f, k]) => {
                    const err = errText(errors[x.id][f], TIER_RULES[f].max)
                    return (
                      <td key={f} className="px-2 py-2">
                        <input type="number" min={0} step="any" inputMode="decimal" value={d[f]} disabled={readOnly}
                          aria-label={`${x.label}: ${t(`admin.tiers.${k}`)}`} aria-invalid={!!err}
                          onChange={(e) => set(x.id, f, e.target.value)} className={`${inputCls} min-w-[5rem]`} />
                        {err && <span className="block text-xs text-destructive text-right" role="alert">{err}</span>}
                      </td>
                    )
                  })}
                  <td className="px-2 py-2 text-center">
                    <input type="checkbox" checked={!!d.active} disabled={readOnly || isNone}
                      aria-label={`${x.label}: ${t('admin.tiers.active')}`}
                      onChange={(e) => set(x.id, 'active', e.target.checked ? '1' : '')} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t('admin.tiers.noneHint')}</p>

      {!readOnly && (
        <>
          <SaveBar dirty={changed.length > 0} invalid={invalid} busy={save.isPending} onSave={() => setConfirming(true)} />
          <form className="flex flex-wrap items-end gap-3 border-t border-border pt-4"
            onSubmit={(e) => { e.preventDefault(); if (keyOk && newLabel.trim()) {add.mutate()} }}>
            <div>
              <label htmlFor="new-tier-key" className="block text-sm font-medium mb-1">{t('admin.tiers.newKey')}</label>
              <input id="new-tier-key" value={newKey} onChange={(e) => setNewKey(e.target.value)} aria-invalid={newKey !== '' && !keyOk}
                aria-describedby={newKey !== '' && !keyOk ? 'new-tier-key-err' : undefined}
                className="px-3 py-2 border border-border rounded-lg" />
              {newKey !== '' && !keyOk && <p id="new-tier-key-err" className="text-xs text-destructive mt-1" role="alert">{t('admin.error.key')}</p>}
            </div>
            <div>
              <label htmlFor="new-tier-label" className="block text-sm font-medium mb-1">{t('admin.tiers.newLabel')}</label>
              <input id="new-tier-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)}
                className="px-3 py-2 border border-border rounded-lg" />
            </div>
            <button type="submit" disabled={!keyOk || !newLabel.trim() || add.isPending}
              className="px-4 py-2 text-sm font-medium border border-primary text-primary rounded-lg disabled:opacity-50">
              {t('admin.tiers.addButton')}
            </button>
          </form>
        </>
      )}
      {confirming && <SaveConfirm busy={save.isPending} onConfirm={() => save.mutate()} onCancel={() => setConfirming(false)} />}
    </section>
  )
}

// ---------------------------------------------------------------- page

/** Platform admin pricing screen. `readOnly` (anyone but a super_admin) shows the prices without editing. */
export function PricingAdminPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation('pricing')
  // The price list is platform-internal: the API only serves it to a super_admin, so other roles
  // get the notice below and no requests are made.
  const enabled = !readOnly
  const config = useQuery({ queryKey: ['pricingConfig'], queryFn: () => pricingService.getConfig(), enabled })
  const modules = useQuery({ queryKey: ['pricingModules'], queryFn: () => pricingService.getModules(), enabled })
  const tiers = useQuery({ queryKey: ['pricingTiers'], queryFn: () => pricingService.getTiers(), enabled })

  const loading = enabled && (config.isLoading || modules.isLoading || tiers.isLoading)
  const failed = enabled && (config.isError || modules.isError || tiers.isError)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-start gap-3">
        <Tags className="w-7 h-7 text-primary mt-1" aria-hidden />
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('admin.title')}</h1>
          <p className="text-muted-foreground">{t('admin.subtitle')}</p>
        </div>
      </div>

      {readOnly && <p className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900" role="note">{t('admin.readOnly')}</p>}
      {enabled && config.data && !config.data.billing_enforced && (
        <p className="rounded-lg bg-muted/40 border border-border p-3 text-sm" role="note">{t('admin.notEnforced')}</p>
      )}

      {loading && (
        <div className="flex justify-center py-12" role="status" aria-label={t('loading')}>
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden />
        </div>
      )}
      {failed && !loading && (
        <ErrorState title={t('admin.loadError')} description="" onRetry={() => { void config.refetch(); void modules.refetch(); void tiers.refetch() }} retryLabel={t('retry')} />
      )}
      {enabled && config.data && modules.data && tiers.data && (
        <>
          <ConfigSection config={config.data} readOnly={readOnly} />
          <ModulesSection modules={modules.data} readOnly={readOnly} />
          <TiersSection tiers={tiers.data} readOnly={readOnly} />
          <PricePreview config={config.data} modules={modules.data} tiers={tiers.data} />
        </>
      )}
    </div>
  )
}
