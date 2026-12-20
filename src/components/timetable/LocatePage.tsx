/** Admin > Where is a student now: for the gate and the office. Search a student, get the plain-sentence answer first. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useGlobalSearch } from '../../hooks/useGlobalSearch'
import { timetableToolsApi } from '../../services/api/timetableToolsApi'
import { serverMessage } from '../identity/serverMessage'

const SEVERITY: Record<string, string> = { critical: 'border-red-300 bg-red-50 text-red-900', warning: 'border-amber-300 bg-amber-50 text-amber-900' }

export function LocatePage({ initialStudentId = '' }: { initialStudentId?: string }) {
  const { t } = useTranslation('common')
  const [term, setTerm] = useState('')
  const [studentId, setStudentId] = useState(initialStudentId)
  const search = useGlobalSearch(term, { types: ['students'] })
  const located = useQuery({
    queryKey: ['locate-student', studentId],
    queryFn: () => timetableToolsApi.locate(studentId),
    enabled: !!studentId,
    refetchInterval: 60_000,
    retry: false,
  })
  const data = located.data
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('timetableTools.locateTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('timetableTools.locateSubtitle')}</p>
      </header>

      <div className="max-w-md">
        <label htmlFor="locate-search" className="mb-1 block text-sm font-medium">{t('timetableTools.findStudent')}</label>
        <input id="locate-search" className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm" value={term}
          placeholder={t('timetableTools.findPlaceholder')} onChange={(e) => setTerm(e.target.value)} />
        {search.results.length > 0 && (
          <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-white" data-testid="locate-results">
            {search.results.filter((r) => r.type === 'student').map((r) => (
              <li key={r.id}>
                <button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                  onClick={() => { setStudentId(r.id); setTerm('') }}>
                  <span className="font-medium">{r.title}</span><span className="text-xs text-muted-foreground">{r.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {located.isLoading && studentId && <p role="status" className="text-sm">{t('loading')}</p>}
      {located.isError && <p role="alert" className="text-sm text-destructive">{serverMessage(located.error) ?? t('timetableTools.locateError')}</p>}

      {data && (
        <section className="space-y-4" aria-live="polite">
          {data.alerts.length > 0 && (
            <ul className="space-y-2" data-testid="locate-alerts">
              {data.alerts.map((a, i) => (
                <li key={i} className={`rounded-lg border px-3 py-2 text-sm ${SEVERITY[a.severity] ?? 'border-border bg-muted'}`}>
                  <span className="font-semibold">{a.title}</span>{a.summary && <span className="block">{a.summary}</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="rounded-xl border border-border bg-white p-4 text-lg font-medium" data-testid="locate-summary">{data.summary}</p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-white p-3"><dt className="text-xs text-muted-foreground">{t('timetableTools.nowLabel')}</dt><dd className="font-medium">{data.now.local_time} · {t(`timetableTools.kinds.${data.now.kind}`)}</dd></div>
            <div className="rounded-lg border border-border bg-white p-3"><dt className="text-xs text-muted-foreground">{t('timetableTools.roomLabel')}</dt><dd className="font-medium">{data.expected.room || '-'}</dd></div>
            <div className="rounded-lg border border-border bg-white p-3"><dt className="text-xs text-muted-foreground">{t('timetableTools.attendanceLabel')}</dt><dd className="font-medium" data-testid="locate-attendance">{t(`timetableTools.attendance.${data.attendance.today_status}`, { defaultValue: data.attendance.today_status })}{data.attendance.on_leave ? ` · ${t('timetableTools.onLeave')}` : ''}</dd></div>
            {data.bus && <div className="rounded-lg border border-border bg-white p-3"><dt className="text-xs text-muted-foreground">{t('timetableTools.busLabel')}</dt><dd className="font-medium" data-testid="locate-bus">{data.bus.on_bus ? t('timetableTools.onBus', { route: data.bus.route }) : t('timetableTools.notOnBus')}</dd></div>}
          </dl>
          <p className="text-xs text-muted-foreground">{t('timetableTools.lookupLogged')}</p>
        </section>
      )}
    </div>
  )
}
