import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useDaySummary } from '../../hooks/useAttendanceModes'
import { toLocalIso } from '../../lib/attendanceDates'
import type { DayStatus } from '../../services/api/attendanceModesApi'

const STATUS_LABEL: Record<DayStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  partial: 'Partly present',
  late: 'Late',
  no_record: 'No record',
}

const STATUS_STYLE: Record<DayStatus, string> = {
  present: 'bg-emerald-100 text-emerald-700',
  absent: 'bg-red-100 text-red-700',
  partial: 'bg-amber-100 text-amber-700',
  late: 'bg-amber-100 text-amber-700',
  no_record: 'bg-muted text-muted-foreground',
}

const label = (s: string) => STATUS_LABEL[s as DayStatus] ?? s.charAt(0).toUpperCase() + s.slice(1)

interface Props {
  studentId?: string
  /** Number of days back to show. */
  days?: number
}

/**
 * Derived day status with an expandable period breakdown.
 * Renders nothing unless the school takes attendance period by period
 * (the API reports its mode with the data).
 */
export function DaySummaryCard({ studentId, days = 30 }: Props) {
  const { from, to } = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days)
    return { from: toLocalIso(start), to: toLocalIso(end) }
  }, [days])
  const { data, isLoading, isError } = useDaySummary(studentId, from, to)
  const [open, setOpen] = useState<string | null>(null)

  if (!studentId || (data && data.mode !== 'period')) {return null}
  if (isLoading) {return <p className="text-sm text-muted-foreground">Loading day-by-day attendance...</p>}
  if (isError || !data) {return null}

  const rows = [...data.results].filter((r) => r.status !== 'no_record').sort((a, b) => b.date.localeCompare(a.date))

  return (
    <section aria-labelledby="day-summary-title" className="bg-white rounded-lg border border-border">
      <div className="px-5 py-4 border-b border-border">
        <h2 id="day-summary-title" className="text-lg font-semibold text-foreground">Day by day</h2>
        <p className="text-xs text-muted-foreground">Tap a day to see each period.</p>
      </div>
      {rows.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">No attendance recorded in the last {days} days.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => {
            const expanded = open === r.date
            return (
              <li key={r.date}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : r.date)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-3 text-left hover:bg-muted/40"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    {r.date}
                  </span>
                  <span className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">{r.present_periods}/{r.total_periods} periods</span>
                    <span className={`px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[r.status] ?? STATUS_STYLE.no_record}`}>
                      {label(r.status)}
                    </span>
                  </span>
                </button>
                {expanded && (
                  <ul className="px-12 pb-3 space-y-1 text-sm">
                    {r.periods.map((p) => (
                      <li key={p.period_id} className="flex justify-between">
                        <span>{p.period_name}</span>
                        <span className="text-muted-foreground">{label(p.status)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
