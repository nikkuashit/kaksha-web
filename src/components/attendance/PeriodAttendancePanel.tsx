import { useEffect, useState } from 'react'
import { Loader2, AlertCircle, Clock, Users } from 'lucide-react'
import { useMyPeriods } from '../../hooks/useAttendanceModes'
import { useAttendanceModeSettings } from '../../hooks/useAttendanceSettings'
import { academicsService, type Section } from '../../services/api/academicsApi'
import { timetableService } from '../../services/api/timetableApi'
import { periodMarkState, periodMarkedCount } from '../../lib/periodMarkState'
import type { Period } from '../../types/timetable.types'
import { earliestMarkableDate, shortTime, todayIso } from '../../lib/attendanceDates'
import { PeriodRoster, type RosterTarget } from './PeriodRoster'

interface Props {
  /** Admins can pick any section and period, not just their own. */
  isAdmin?: boolean
}

/** "My periods today" for period-mode schools. */
export function PeriodAttendancePanel({ isAdmin = false }: Props) {
  const today = todayIso()
  const [date, setDate] = useState(today)
  const [target, setTarget] = useState<RosterTarget | null>(null)
  const { data: settings } = useAttendanceModeSettings()
  const { data, isLoading, isError, refetch } = useMyPeriods(date)

  // The API applies backdating limits to teachers only; school admins are exempt.
  const min = isAdmin ? undefined : earliestMarkableDate(!!settings?.allow_backdated_entry, settings?.max_backdated_days ?? 0)

  if (target) {
    return <PeriodRoster target={target} date={date} onBack={() => setTarget(null)} />
  }

  const items = (data?.items ?? []).filter((i) => i.period_id)
  const isToday = date === today

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-border p-4 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="period-date" className="block text-sm font-medium text-foreground mb-1.5">Date</label>
          <input
            id="period-date"
            type="date"
            value={date}
            min={min}
            max={today}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="px-3.5 py-2.5 border border-border rounded-lg text-sm"
          />
        </div>
        {min === today && (
          <p className="text-xs text-muted-foreground pb-2">Past days are locked. Ask your school admin to allow backdating.</p>
        )}
      </div>

      <section aria-labelledby="my-periods-title" className="space-y-3">
        <h2 id="my-periods-title" className="text-lg font-semibold text-foreground">
          {isToday ? 'My periods today' : `My periods on ${date}`}
        </h2>
        {isLoading && (
          <div role="status" className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <span className="sr-only">Loading periods</span>
          </div>
        )}
        {isError && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span className="text-red-700">Could not load your periods.</span>
            <button onClick={() => void refetch()} className="ml-auto text-sm font-medium text-red-600">Retry</button>
          </div>
        )}
        {data && items.length === 0 && (
          <div className="bg-white rounded-lg border border-border p-8 text-center text-muted-foreground">
            No periods {isToday ? 'today' : 'on this day'}
          </div>
        )}
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((i) => (
            <li key={i.entry_id ?? `${i.period_id}-${i.section_id}`}>
              <button
                onClick={() =>
                  setTarget({
                    sectionId: i.section_id,
                    sectionName: i.section_name,
                    periodId: i.period_id!,
                    periodName: i.period_name ?? 'Period',
                  })
                }
                className="w-full text-left bg-white rounded-lg border border-border p-4 hover:border-primary/50 hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{i.period_name}</span>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    {shortTime(i.start_time)}-{shortTime(i.end_time)}
                  </span>
                </div>
                <p className="text-sm text-foreground mt-1">
                  {i.section_name}{i.subject ? ` · ${i.subject}` : ''}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      periodMarkState(i) === 'complete' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {periodMarkState(i) === 'complete'
                      ? `Marked ${periodMarkedCount(i)}/${i.total_students}`
                      : periodMarkState(i) === 'partial'
                        ? `Partly marked ${periodMarkedCount(i)}/${i.total_students}`
                        : 'Not marked'}
                  </span>
                  {i.is_substitution && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                      Substitution
                    </span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin && <AdminPicker onOpen={setTarget} />}
    </div>
  )
}

function AdminPicker({ onOpen }: { onOpen: (t: RosterTarget) => void }) {
  const [sections, setSections] = useState<Section[]>([])
  const [periods, setPeriods] = useState<Period[]>([])
  const [sectionId, setSectionId] = useState('')
  const [periodId, setPeriodId] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([academicsService.getSections({ is_active: true }), timetableService.getPeriods({ is_active: true })])
      .then(([s, p]) => {
        if (cancelled) {return}
        setSections(s.results)
        setPeriods(p)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  const section = sections.find((s) => s.id === sectionId)
  const period = periods.find((p) => p.id === periodId)

  return (
    <section aria-labelledby="any-period-title" className="bg-white rounded-lg border border-border p-4 space-y-3">
      <h2 id="any-period-title" className="text-lg font-semibold text-foreground flex items-center gap-2">
        <Users className="w-4 h-4" /> Any section and period
      </h2>
      {failed && <p role="alert" className="text-sm text-destructive">Could not load sections and periods.</p>}
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="admin-section" className="block text-sm font-medium mb-1.5">Section</label>
          <select
            id="admin-section"
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white min-w-48"
          >
            <option value="">Select section</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="admin-period" className="block text-sm font-medium mb-1.5">Period</label>
          <select
            id="admin-period"
            value={periodId}
            onChange={(e) => setPeriodId(e.target.value)}
            className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white min-w-48"
          >
            <option value="">Select period</option>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.name} ({shortTime(p.start_time)})</option>)}
          </select>
        </div>
        <button
          disabled={!section || !period}
          onClick={() =>
            section && period &&
            onOpen({ sectionId: section.id, sectionName: section.full_name, periodId: period.id, periodName: period.name })
          }
          className="px-4 py-2.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          Open roster
        </button>
      </div>
    </section>
  )
}
