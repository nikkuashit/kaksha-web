import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useMyPreferences, useSaveMyPreferences } from '../../hooks/useHub'
import { hubErrorMessages, type HubChannel } from '../../services/api/hubApi'
import { maskPhone } from '../../lib/hubMasking'
import { PARENT_CHANNELS, channelIsOn } from '../../lib/hubPrefs'
import { Card, ErrorList, LoadError, LoadingBlock, Switch } from './hubUi'
import { inputClass } from './hubHelpers'
import { dynamicKey } from '@/lib/dynamicKey'

export function GuardianPreferences() {
  const { t } = useTranslation('hub')
  const { user } = useAuth()
  const { data, isLoading, isError, refetch } = useMyPreferences()
  const save = useSaveMyPreferences()
  const [problems, setProblems] = useState<string[]>([])

  const fail = (err: unknown) => setProblems(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])

  const toggle = async (channel: HubChannel, on: boolean) => {
    setProblems([])
    try {
      await save.mutateAsync({ consents: { [channel]: on ? 'opted_in' : 'opted_out' } })
      toast.success(t(on ? 'prefs.channelOn' : 'prefs.channelOff', { channel: t(dynamicKey(`prefs.channelName.${channel}`)) }))
    } catch (err) {
      fail(err)
    }
  }

  const changeLanguage = async (language: string) => {
    setProblems([])
    try {
      await save.mutateAsync({ language })
      toast.success(t('prefs.languageSaved'))
    } catch (err) {
      fail(err)
    }
  }

  const phone = user?.phone ? maskPhone(user.phone) : ''

  return (
    <div className="max-w-2xl mx-auto space-y-6" data-testid="guardian-preferences">
      <Link to="/parent/notifications" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground min-h-[44px]">
        <ArrowLeft className="w-4 h-4" aria-hidden /> {t('prefs.back')}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{t('prefs.title')}</h1>
        <p className="text-muted-foreground">{t('prefs.subtitle')}</p>
      </div>

      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('prefs.loadError')} onRetry={() => void refetch()} />}

      {data && (
        <>
          <Card title={t('prefs.language.title')} subtitle={t('prefs.language.subtitle')} headingId="prefs-language-heading">
            <label htmlFor="prefs-language" className="sr-only">{t('prefs.language.title')}</label>
            <select
              id="prefs-language"
              className={inputClass}
              value={data.language}
              disabled={save.isPending}
              onChange={(e) => void changeLanguage(e.target.value)}
            >
              <option value="">{t('prefs.language.default', { name: data.languages?.[data.effective_language] ?? data.effective_language })}</option>
              {Object.entries(data.languages ?? {}).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </Card>

          <Card title={t('prefs.channels.title')} subtitle={t('prefs.channels.subtitle')} headingId="prefs-channels-heading">
            <ul className="divide-y divide-border">
              {PARENT_CHANNELS.map((c) => {
                const on = channelIsOn(data.consents, c)
                const unset = ((data.consents as Record<string, string>)?.[c] ?? 'unknown') === 'unknown'
                return (
                  <li key={c} className="flex items-center justify-between gap-4 py-3" data-testid={`pref-${c}`}>
                    <div>
                      <p id={`pref-${c}-label`} className="font-medium">{t(dynamicKey(`prefs.channelName.${c}`))}</p>
                      <p id={`pref-${c}-help`} className="text-sm text-muted-foreground">
                        {t(dynamicKey(`prefs.channelHelp.${c}`))}
                        {unset && c !== 'push' && <> {t('prefs.unset')}</>}
                      </p>
                    </div>
                    <Switch
                      checked={on}
                      onChange={(v) => void toggle(c, v)}
                      labelledBy={`pref-${c}-label`}
                      describedBy={`pref-${c}-help`}
                      disabled={save.isPending}
                      testId={`pref-switch-${c}`}
                    />
                  </li>
                )
              })}
            </ul>
            <p className="text-sm text-muted-foreground" data-testid="prefs-stop">{t('prefs.stop')}</p>
            <p className="text-sm text-muted-foreground" data-testid="prefs-quiet">{t('prefs.quiet')}</p>
            <div role="note" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900" data-testid="prefs-critical">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
              <p>{t('prefs.critical')}</p>
            </div>
          </Card>

          <Card title={t('prefs.phones.title')} subtitle={t('prefs.phones.subtitle')} headingId="prefs-phones-heading">
            {phone ? (
              <ul data-testid="prefs-phones"><li className="font-mono">{phone}</li></ul>
            ) : (
              <p className="text-sm text-muted-foreground" data-testid="prefs-no-phone">{t('prefs.phones.none')}</p>
            )}
            <p className="text-xs text-muted-foreground">{t('prefs.phones.change')}</p>
          </Card>
          <ErrorList messages={problems} />
        </>
      )}
    </div>
  )
}
