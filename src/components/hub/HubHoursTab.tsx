import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import { useConfirm } from '../ui/confirm-dialog'
import { useHubSettings, useSaveHubSettings } from '../../hooks/useHub'
import { hubErrorMessages, type HubSettings } from '../../services/api/hubApi'
import { CAP_CHANNELS, toForm, toPatch, validateForm, type HoursForm } from '../../lib/hubSettingsForm'
import { Card, ErrorList, LoadError, LoadingBlock, Switch } from './hubUi'
import { buttonPrimary, buttonSecondary, inputClass } from './hubHelpers'
import { dynamicKey } from '../../lib/dynamicKey'

const TIMEZONES = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Colombo', 'Asia/Singapore', 'UTC']
// API weekday numbers: 0 = Monday .. 6 = Sunday
const DAYS = [0, 1, 2, 3, 4, 5, 6]

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function ConsentCard({ settings, canEdit }: { settings: HubSettings; canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const save = useSaveHubSettings()
  const { confirm, dialog } = useConfirm()
  const [problems, setProblems] = useState<string[]>([])
  const toggle = async (next: boolean) => {
    setProblems([])
    const ok = await confirm({
      title: t(next ? 'hours.consent.confirmOn.title' : 'hours.consent.confirmOff.title'),
      description: t(next ? 'hours.consent.confirmOn.body' : 'hours.consent.confirmOff.body'),
      confirmLabel: t(next ? 'hours.consent.confirmOn.action' : 'hours.consent.confirmOff.action'),
      cancelLabel: t('cancel'),
    })
    if (!ok) {return}
    try {
      await save.mutateAsync({ assume_consent_for_transactional: next })
      toast.success(t(next ? 'hours.consent.turnedOn' : 'hours.consent.turnedOff'))
    } catch (err) {
      setProblems(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])
    }
  }
  return (
    <Card title={t('hours.consent.title')} headingId="hub-consent-heading" testId="hub-consent-card">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p id="hub-consent-label" className="font-medium">{t('hours.consent.label')}</p>
          <p id="hub-consent-help" className="text-sm text-muted-foreground">{t('hours.consent.help')}</p>
          <p className="text-sm text-muted-foreground">{t('hours.consent.stop')}</p>
        </div>
        <Switch
          checked={settings.assume_consent_for_transactional}
          onChange={(v) => void toggle(v)}
          labelledBy="hub-consent-label"
          describedBy="hub-consent-help"
          disabled={!canEdit || save.isPending}
          testId="hub-consent-switch"
        />
      </div>
      <ErrorList messages={problems} />
      {dialog}
    </Card>
  )
}

function HoursFormView({ settings, canEdit }: { settings: HubSettings; canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const save = useSaveHubSettings()
  const [form, setForm] = useState<HoursForm>(() => toForm(settings))
  const [newDate, setNewDate] = useState('')
  const [serverErrors, setServerErrors] = useState<string[]>([])
  const errors = validateForm(form)
  const hasErrors = Object.keys(errors).length > 0
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(settings))
  const set = <K extends keyof HoursForm>(k: K, v: HoursForm[K]) => setForm((f) => ({ ...f, [k]: v }))
  const msg = (code: string | undefined) => (code ? t(dynamicKey(`hours.errors.${code}`)) : undefined)
  const dis = !canEdit || save.isPending

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (hasErrors) {return}
    setServerErrors([])
    try {
      await save.mutateAsync(toPatch(form, settings))
      toast.success(t('hours.saved'))
    } catch (err) {
      setServerErrors(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-6" noValidate data-testid="hub-hours-form">
      <Card title={t('hours.school.title')} subtitle={t('hours.school.subtitle')} headingId="hub-hours-heading">
        <fieldset disabled={dis} className="space-y-2" aria-describedby={errors.days ? 'hub-days-err' : undefined}>
          <legend className="text-sm font-medium">{t('hours.days')}</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d) => {
              const on = form.days.includes(d)
              return (
                <label key={d} className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border text-sm cursor-pointer ${on ? 'border-primary bg-primary/10' : 'border-border'}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => set('days', e.target.checked ? [...form.days, d].sort() : form.days.filter((x) => x !== d))}
                    className="h-4 w-4"
                  />
                  {t(dynamicKey(`hours.day.${d}`))}
                </label>
              )
            })}
          </div>
          {errors.days && <p id="hub-days-err" role="alert" className="text-xs text-destructive">{msg(errors.days)}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="hub-open" label={t('hours.open')} error={msg(errors.open)}>
            <input id="hub-open" type="time" value={form.open} disabled={dis} onChange={(e) => set('open', e.target.value)} className={inputClass} aria-invalid={!!errors.open} />
          </Field>
          <Field id="hub-close" label={t('hours.close')}>
            <input id="hub-close" type="time" value={form.close} disabled={dis} onChange={(e) => set('close', e.target.value)} className={inputClass} aria-invalid={!!errors.open} />
          </Field>
          <Field id="hub-tz" label={t('hours.timezone')} error={msg(errors.timezone)} hint={t('hours.timezoneHint')}>
            <input id="hub-tz" list="hub-tz-list" value={form.timezone} disabled={dis} onChange={(e) => set('timezone', e.target.value)} className={inputClass} aria-invalid={!!errors.timezone} />
            <datalist id="hub-tz-list">{TIMEZONES.map((z) => <option key={z} value={z} />)}</datalist>
          </Field>
        </div>
        <p className="text-sm text-muted-foreground" data-testid="hub-voice-note">{t('hours.voiceNote')}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="hub-win-start" label={t('hours.windowStart')} error={msg(errors.window)} hint={t('hours.windowHint')}>
            <input id="hub-win-start" type="time" value={form.windowStart} disabled={dis} onChange={(e) => set('windowStart', e.target.value)} className={inputClass} aria-invalid={!!errors.window} />
          </Field>
          <Field id="hub-win-end" label={t('hours.windowEnd')}>
            <input id="hub-win-end" type="time" value={form.windowEnd} disabled={dis} onChange={(e) => set('windowEnd', e.target.value)} className={inputClass} aria-invalid={!!errors.window} />
          </Field>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium" id="hub-closed-label">{t('hours.closedDates')}</p>
          <p className="text-xs text-muted-foreground">{t('hours.closedHint')}</p>
          <ul className="flex flex-wrap gap-2" aria-labelledby="hub-closed-label">
            {form.closedDates.map((d) => (
              <li key={d} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-sm">
                {d}
                {canEdit && (
                  <button type="button" aria-label={t('hours.removeDate', { date: d })} className="p-2 -m-1" onClick={() => set('closedDates', form.closedDates.filter((x) => x !== d))}>
                    <X className="w-3.5 h-3.5" aria-hidden />
                  </button>
                )}
              </li>
            ))}
            {form.closedDates.length === 0 && <li className="text-sm text-muted-foreground">{t('hours.noClosed')}</li>}
          </ul>
          {canEdit && (
            <div className="flex gap-2 items-end">
              <div>
                <label htmlFor="hub-new-date" className="sr-only">{t('hours.addDateLabel')}</label>
                <input id="hub-new-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className={inputClass} />
              </div>
              <button
                type="button"
                className={buttonSecondary}
                disabled={!newDate || form.closedDates.includes(newDate)}
                onClick={() => { set('closedDates', [...form.closedDates, newDate].sort()); setNewDate('') }}
              >
                {t('hours.addDate')}
              </button>
            </div>
          )}
        </div>
      </Card>

      <Card title={t('hours.rules.title')} subtitle={t('hours.rules.subtitle')} headingId="hub-rules-heading">
        <Field id="hub-lang" label={t('hours.language')} hint={t('hours.languageHint')}>
          <select id="hub-lang" value={form.defaultLanguage} disabled={dis} onChange={(e) => set('defaultLanguage', e.target.value)} className={inputClass}>
            <option value="">{t('hours.languageAuto')}</option>
            {Object.entries(settings.languages ?? {}).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </Field>

        <fieldset disabled={dis} className="space-y-2" aria-describedby="hub-caps-hint">
          <legend className="text-sm font-medium">{t('hours.dailyCaps')}</legend>
          <p id="hub-caps-hint" className="text-xs text-muted-foreground">{t('hours.dailyCapsHint')}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {CAP_CHANNELS.map((c) => (
              <div key={c}>
                <label htmlFor={`hub-cap-${c}`} className="block text-sm mb-1">{t(`channel.${c}`)}</label>
                <input
                  id={`hub-cap-${c}`}
                  inputMode="numeric"
                  placeholder={t('hours.noLimit')}
                  value={form.caps[c]}
                  onChange={(e) => set('caps', { ...form.caps, [c]: e.target.value })}
                  className={inputClass}
                  aria-invalid={!!errors.caps}
                />
              </div>
            ))}
          </div>
          {errors.caps && <p role="alert" className="text-xs text-destructive">{msg(errors.caps)}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="hub-monthly" label={t('hours.monthlyCap')} hint={t('hours.monthlyHint')} error={msg(errors.monthly)}>
            <input id="hub-monthly" inputMode="decimal" placeholder={t('hours.noLimit')} value={form.monthlyCap} disabled={dis} onChange={(e) => set('monthlyCap', e.target.value)} className={inputClass} aria-invalid={!!errors.monthly} />
          </Field>
          <Field id="hub-threshold" label={t('hours.threshold')} hint={t('hours.thresholdHint')} error={msg(errors.threshold)}>
            <input id="hub-threshold" inputMode="numeric" value={form.threshold} disabled={dis} onChange={(e) => set('threshold', e.target.value)} className={inputClass} aria-invalid={!!errors.threshold} />
          </Field>
        </div>
        <p className="text-sm text-muted-foreground">{t('hours.criticalNote')}</p>
      </Card>

      <ErrorList messages={serverErrors} />
      {canEdit ? (
        <div className="flex gap-2">
          <button type="submit" className={buttonPrimary} disabled={!dirty || hasErrors || save.isPending} data-testid="hub-hours-save">
            {save.isPending ? t('saving') : t('save')}
          </button>
          {dirty && <button type="button" className={buttonSecondary} onClick={() => { setForm(toForm(settings)); setServerErrors([]) }}>{t('policy.discard')}</button>}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('readOnlyNote')}</p>
      )}
    </form>
  )
}

export function HubHoursTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const { data, isLoading, isError, refetch } = useHubSettings()
  return (
    <div className="space-y-6">
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('hours.loadError')} onRetry={() => void refetch()} />}
      {data && (
        <>
          <HoursFormView key={JSON.stringify([data.hours, data.daily_cap_per_channel, data.monthly_cost_cap, data.alert_threshold_percent, data.default_language])} settings={data} canEdit={canEdit} />
          <ConsentCard settings={data} canEdit={canEdit} />
        </>
      )}
    </div>
  )
}
