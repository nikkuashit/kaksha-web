import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from '../../contexts/AuthContext'
import { localeApi, type LocalePatch, type LocaleSettings } from '../../services/api/localeApi'
import { LANGUAGES } from '../../lib/languages'
import { rememberLocale } from '../../lib/locale'
import { serverMessage } from './serverMessage'

/** A reference Monday (2024-01-01) to get weekday names in the person's language. Index = Python weekday, Mon=0. */
const monday = (i: number) => new Date(2024, 0, 1 + i)

function names(language: string, type: 'region' | 'currency') {
  try { return new Intl.DisplayNames([language], { type }) } catch { return null }
}

interface FormState { country: string; currency: string; timezone: string; language: string; weekend: number[] }

function fromSettings(s: LocaleSettings): FormState {
  return { country: s.country_code, currency: s.currency, timezone: s.timezone, language: s.language, weekend: s.weekend_days }
}

/** Settings block: the school's country, currency, time zone, default language and weekend. School admins only. */
export function LocaleSettingsCard() {
  const { t, i18n } = useTranslation('identity')
  const { readOnly } = useAuth()
  const ids = useId()
  const query = useQuery({ queryKey: ['school-locale'], queryFn: () => localeApi.get() })
  const [form, setForm] = useState<FormState | null>(null)
  useEffect(() => { if (query.data) { setForm(fromSettings(query.data)) } }, [query.data])

  const save = useMutation({
    mutationFn: (patch: LocalePatch) => localeApi.save(patch),
    onSuccess: (saved) => {
      rememberLocale(saved)
      toast.success(t('locale.saved'))
      window.setTimeout(() => window.location.reload(), 1200)
    },
    onError: (err) => { toast.error(serverMessage(err) ?? t('locale.saveFailed')) },
  })

  if (query.isError) { return <section className="rounded-lg border border-border bg-white p-6"><p role="alert" className="text-sm text-destructive">{t('locale.loadFailed')}</p></section> }
  if (!form || !query.data) { return <section className="rounded-lg border border-border bg-white p-6"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /></section> }

  const language = i18n.resolvedLanguage ?? i18n.language
  const regions = names(language, 'region')
  const currencies = names(language, 'currency')
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'long' })
  const { options } = query.data
  const canEdit = !readOnly
  const set = (patch: Partial<FormState>) => setForm({ ...form, ...patch })
  const dirty = JSON.stringify(form) !== JSON.stringify(fromSettings(query.data))

  const chooseCountry = (code: string) => {
    const pack = options.countries.find((c) => c.code === code)
    set(pack ? { country: code, currency: pack.currency, timezone: pack.timezone, language: pack.default_language, weekend: pack.weekend_days } : { country: code })
  }
  const toggleDay = (i: number) => set({ weekend: form.weekend.includes(i) ? form.weekend.filter((d) => d !== i) : [...form.weekend, i].sort() })
  const field = 'mt-1 block w-full rounded-lg border border-border bg-white px-3 py-2 text-sm min-h-11 disabled:bg-muted'

  return (
    <section className="rounded-lg border border-border bg-white p-6 space-y-4" aria-labelledby={`${ids}-title`}>
      <div>
        <h2 id={`${ids}-title`} className="text-lg font-semibold text-foreground">{t('locale.title')}</h2>
        <p className="text-sm text-muted-foreground mt-1">{t('locale.helper')}</p>
        {!canEdit && <p className="text-sm text-muted-foreground mt-1">{t('locale.readOnlyNote')}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium" htmlFor={`${ids}-country`}>{t('locale.country')}
          <select id={`${ids}-country`} className={field} disabled={!canEdit} value={form.country} onChange={(e) => chooseCountry(e.target.value)}>
            {options.countries.map((c) => <option key={c.code} value={c.code}>{regions?.of(c.code) ?? c.code}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium" htmlFor={`${ids}-currency`}>{t('locale.currency')}
          <select id={`${ids}-currency`} className={field} disabled={!canEdit} value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
            {options.currencies.map((c) => <option key={c} value={c}>{`${c} · ${currencies?.of(c) ?? c}`}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium" htmlFor={`${ids}-tz`}>{t('locale.timezone')}
          <input id={`${ids}-tz`} list={`${ids}-tzlist`} className={field} disabled={!canEdit} value={form.timezone} onChange={(e) => set({ timezone: e.target.value })} />
          <datalist id={`${ids}-tzlist`}>{options.countries.map((c) => <option key={c.code} value={c.timezone} />)}</datalist>
        </label>
        <label className="text-sm font-medium" htmlFor={`${ids}-lang`}>{t('locale.language')}
          <select id={`${ids}-lang`} className={field} disabled={!canEdit} value={form.language} onChange={(e) => set({ language: e.target.value })}>
            {options.languages.map((code) => <option key={code} value={code} lang={code}>{LANGUAGES.find((l) => l.code === code)?.nativeName ?? code}</option>)}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted-foreground">{t('locale.languageHelp')}</span>
        </label>
      </div>
      <fieldset disabled={!canEdit}>
        <legend className="text-sm font-medium">{t('locale.weekend')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <label key={i} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
              <input type="checkbox" checked={form.weekend.includes(i)} onChange={() => toggleDay(i)} />
              {weekday.format(monday(i))}
            </label>
          ))}
        </div>
      </fieldset>
      {canEdit && (
        <button type="button" disabled={!dirty || save.isPending}
          onClick={() => save.mutate({ country_code: form.country, currency: form.currency, timezone: form.timezone, default_language: form.language, weekend_days: form.weekend })}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {save.isPending ? t('locale.saving') : t('locale.save')}
        </button>
      )}
    </section>
  )
}
