/** Admin > Timetable > Teachers by period: who teaches what each period, who is free, and any clash. Read-only. */
import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { timetableToolsApi, type MatrixCell } from '../../services/api/timetableToolsApi'
import { dynamicKey } from '../../lib/dynamicKey'

const DAYS = [0, 1, 2, 3, 4, 5, 6]

function Cell({ cell, t }: { cell: MatrixCell | undefined; t: TFunction<'common'> }) {
  if (!cell) {return <td className="border p-2 text-xs text-green-700" data-testid="cell-free">{t('timetableTools.free')}</td>}
  const away = cell.free
  return (
    <td className={`border p-2 text-xs ${cell.clash ? 'bg-red-50' : away ? 'bg-green-50' : ''}`} data-testid={cell.clash ? 'cell-clash' : away ? 'cell-away' : 'cell-lesson'}>
      <span className="block font-medium">{cell.section}</span>
      <span className="block text-muted-foreground">{cell.subject}{cell.room ? ` · ${cell.room}` : ''}</span>
      {cell.clash && <span className="block font-semibold text-red-700">{t('timetableTools.clashFlag')}</span>}
      {away && <span className="block text-green-700">{t('timetableTools.coveredBy', { name: cell.covered_by ?? '' })}</span>}
      {cell.covering_for && <span className="block text-blue-700">{t('timetableTools.coveringFor', { name: cell.covering_for })}</span>}
    </td>
  )
}

export function MatrixPage() {
  const { t } = useTranslation('common')
  const [day, setDay] = useState<number | null>(null)
  const [week, setWeek] = useState(false)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['timetable-matrix', day, week],
    queryFn: () => timetableToolsApi.matrix({ ...(day !== null ? { day } : {}), week }),
    retry: false,
  })
  const regular = data?.periods.filter((p) => p.type === 'regular') ?? []
  const columns = week && data
    ? Array.from(new Set(data.teachers.flatMap((tc) => Object.keys(tc.cells)))).sort().map((key) => {
        const [d, pid] = key.split(':')
        const day: string = t(dynamicKey(`timetableTools.days.${d}`))
        return { key, label: `${day} ${data.periods.find((p) => p.id === pid)?.name ?? ''}` }
      })
    : regular.map((p) => ({ key: p.id, label: `${p.name} ${p.start}-${p.end}` }))
  const names = data ? Object.fromEntries(data.periods.map((p) => [p.id, p.name])) : {}

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('timetableTools.matrixTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('timetableTools.matrixSubtitle')}</p>
      </header>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">{t('timetableTools.day')}
          <select className="mt-1 block rounded-lg border border-border bg-white px-3 py-2 text-sm" disabled={week}
            value={day ?? data?.day ?? ''} onChange={(e) => setDay(Number(e.target.value))}>
            {DAYS.map((d) => <option key={d} value={d}>{t(dynamicKey(`timetableTools.days.${d}`))}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={week} onChange={(e) => setWeek(e.target.checked)} />
          {t('timetableTools.wholeWeek')}
        </label>
        <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm print:hidden" onClick={() => window.print()}>{t('timetableTools.print')}</button>
      </div>

      {isLoading && <p role="status" className="text-sm">{t('loading')}</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">{t('timetableTools.loadError')} <button type="button" className="underline" onClick={() => void refetch()}>{t('retry')}</button></p>
      )}
      {data && !data.template && <p className="text-sm text-muted-foreground">{t('timetableTools.noTemplate')}</p>}

      {data && data.clashes.length > 0 && (
        <section role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3" aria-label={t('timetableTools.clashes')}>
          <h2 className="text-sm font-semibold text-red-800">{t('timetableTools.clashes')}</h2>
          <ul className="mt-1 list-disc pl-5 text-sm text-red-900" data-testid="clash-list">
            {data.clashes.map((c) => (
              <li key={`${c.teacher_id}-${c.day}-${c.period_id}`}>
                {t('timetableTools.clashLine', { teacher: c.teacher, period: names[c.period_id] ?? '', day: t(dynamicKey(`timetableTools.days.${c.day}`)), sections: c.sections.join(', ') })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.template && data.teachers.length === 0 && <p className="text-sm text-muted-foreground">{t('timetableTools.noTeachers')}</p>}
      {data && data.teachers.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="matrix-table">
            <thead>
              <tr>
                <th className="border p-2 text-left">{t('timetableTools.teacher')}</th>
                {columns.map((c) => <th key={c.key} className="border p-2 text-left text-xs font-semibold">{c.label}</th>)}
                <th className="border p-2 text-left text-xs font-semibold">{t('timetableTools.load')}</th>
              </tr>
            </thead>
            <tbody>
              {data.teachers.map((tc) => (
                <tr key={tc.id} data-testid="matrix-row">
                  <th scope="row" className="border p-2 text-left font-medium">{tc.name}<span className="block text-xs font-normal text-muted-foreground">{tc.employee_code}</span></th>
                  {columns.map((c) => <Cell key={c.key} cell={tc.cells[c.key]} t={t} />)}
                  <td className="border p-2 text-xs">{t('timetableTools.loadValue', { lessons: tc.load, free: tc.free_periods })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && !week && data.template && regular.length > 0 && (
        <section aria-labelledby="free-title" className="space-y-2">
          <h2 id="free-title" className="text-base font-semibold">{t('timetableTools.whoIsFree')}</h2>
          <ul className="space-y-1 text-sm" data-testid="free-list">
            {regular.map((p) => (
              <li key={p.id}><span className="font-medium">{p.name}:</span> {data.free_by_period[p.id]?.length ? data.free_by_period[p.id].join(', ') : t('timetableTools.nobodyFree')}</li>
            ))}
          </ul>
        </section>
      )}

      {data && data.unassigned.length > 0 && (
        <section aria-labelledby="unassigned-title" className="space-y-1">
          <h2 id="unassigned-title" className="text-base font-semibold">{t('timetableTools.unassigned')}</h2>
          <ul className="list-disc pl-5 text-sm" data-testid="unassigned-list">
            {data.unassigned.map((u) => <li key={`${u.section}-${u.period_id}-${u.day}`}>{u.section}, {u.subject || '-'}, {names[u.period_id] ?? ''}</li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
