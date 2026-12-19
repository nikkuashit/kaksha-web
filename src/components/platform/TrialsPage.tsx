/** Company console > Trials: schools still on a free trial, soonest ending first, with a way to give more days. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, platformApi } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { ErrorLine, PageHeader, ghost, inputClass } from './platformUi'

const DAY_CHOICES = [7, 14, 30]

export function TrialsPage() {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const { data, isError } = useQuery({ queryKey: ['platform', 'trials'], queryFn: () => platformApi.trials(), retry: false })
  const [days, setDays] = useState<Record<string, number>>({})
  const extend = useMutation({
    mutationFn: (v: { id: string; days: number }) => platformApi.extendTrial(v.id, v.days),
    onSuccess: () => { toast.success(t('trials.extended')); void qc.invalidateQueries({ queryKey: ['platform', 'trials'] }) },
    onError: (err) => toast.error(serverMessage(err) ?? t('trials.failed')),
  })
  return (
    <div className="space-y-5">
      <PageHeader title={t('trials.title')} subtitle={t('trials.subtitle')} />
      <ErrorLine message={isError ? t('trials.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('trials.empty')}</p>}
      <ul className="space-y-2">
        {(data?.results ?? []).map((r) => (
          <li key={r.id} data-testid="trial-row" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3">
            <span className="min-w-0">
              <Link to="/platform/schools/$id" params={{ id: r.id }} className="block truncate text-sm font-semibold text-primary underline">{r.name}</Link>
              <span className="block text-xs text-muted-foreground">{[r.city, r.plan, t('trials.students', { count: r.students })].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2 text-sm">
              <span className={r.days_left !== null && r.days_left <= 3 ? 'font-semibold text-red-700' : 'text-muted-foreground'} data-testid="trial-left">
                {r.days_left === null ? '—' : r.days_left < 0 ? t('trials.ended', { count: -r.days_left }) : t('trials.left', { count: r.days_left })}
              </span>
              {can(me, 'demos.write') && (
                <>
                  <label className="sr-only" htmlFor={`tr-${r.id}`}>{t('trials.addDays')}</label>
                  <select id={`tr-${r.id}`} className={`${inputClass} w-auto`} value={days[r.id] ?? DAY_CHOICES[0]} onChange={(e) => setDays((d) => ({ ...d, [r.id]: Number(e.target.value) }))}>
                    {DAY_CHOICES.map((n) => <option key={n} value={n}>{t('trials.plusDays', { count: n })}</option>)}
                  </select>
                  <button type="button" className={ghost} disabled={extend.isPending} onClick={() => extend.mutate({ id: r.id, days: days[r.id] ?? DAY_CHOICES[0] })}>{t('trials.extend')}</button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
