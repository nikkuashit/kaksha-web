import { useEffect, useState } from 'react'
import { Download, Loader2, AlertCircle } from 'lucide-react'
import { useChronicAbsence } from '../../hooks/useAttendanceModes'
import { academicsService, type Section } from '../../services/api/academicsApi'
import { downloadBlob, toCsv } from '../../lib/csv'
import { toLocalIso, todayIso } from '../../lib/attendanceDates'

const field = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return toLocalIso(d)
}

function sectionLabel(s: string | { name: string } | null): string {
  return typeof s === 'string' ? s : s?.name ?? ''
}

interface Form { from: string; to: string; section: string; threshold: number; minDays: number }

export function ChronicAbsenceReport() {
  const initial: Form = { from: daysAgo(30), to: todayIso(), section: '', threshold: 75, minDays: 5 }
  const [form, setForm] = useState<Form>(initial)
  const [applied, setApplied] = useState<Form>(initial)
  const [sections, setSections] = useState<Section[]>([])

  useEffect(() => {
    academicsService.getSections({ is_active: true }).then((r) => setSections(r.results)).catch(() => undefined)
  }, [])

  const { data, isLoading, isError, refetch } = useChronicAbsence({
    from: applied.from,
    to: applied.to,
    section: applied.section,
    threshold_percent: applied.threshold,
    min_days: applied.minDays,
  })

  const exportCsv = () => {
    if (!data) {return}
    const csv = toCsv(
      ['Student', 'Admission no.', 'Section', 'Attendance %', 'Days present', 'Days absent', 'Days recorded', 'Consecutive absent days'],
      data.map((r) => [r.student.name, r.student.admission_number, sectionLabel(r.section), r.percentage, r.days_present, r.days_absent, r.days_recorded, r.consecutive_absent_days]),
    )
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `chronic-absence-${applied.from}-to-${applied.to}.csv`)
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => { e.preventDefault(); setApplied(form) }}
        className="bg-white rounded-lg border border-border p-4 flex flex-wrap items-end gap-4"
      >
        <div>
          <label htmlFor="ch-from" className="block text-sm font-medium mb-1.5">From</label>
          <input id="ch-from" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} className={field} />
        </div>
        <div>
          <label htmlFor="ch-to" className="block text-sm font-medium mb-1.5">To</label>
          <input id="ch-to" type="date" value={form.to} max={todayIso()} onChange={(e) => setForm({ ...form, to: e.target.value })} className={field} />
        </div>
        <div>
          <label htmlFor="ch-section" className="block text-sm font-medium mb-1.5">Section</label>
          <select id="ch-section" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className={field}>
            <option value="">All sections</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ch-threshold" className="block text-sm font-medium mb-1.5">Attendance below (%)</label>
          <input id="ch-threshold" type="number" min={0} max={100} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })} className={`${field} w-28`} />
        </div>
        <div>
          <label htmlFor="ch-min" className="block text-sm font-medium mb-1.5">Minimum days recorded</label>
          <input id="ch-min" type="number" min={1} value={form.minDays} onChange={(e) => setForm({ ...form, minDays: Number(e.target.value) })} className={`${field} w-28`} />
        </div>
        <button type="submit" className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90">Apply</button>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!data || data.length === 0}
          className="ml-auto flex items-center gap-2 px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Download CSV
        </button>
      </form>

      {isLoading && (
        <div role="status" className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="sr-only">Loading chronic absence</span>
        </div>
      )}
      {isError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-red-700">Could not load the chronic absence report.</span>
          <button onClick={() => void refetch()} className="ml-auto text-sm font-medium text-red-600">Retry</button>
        </div>
      )}
      {data && data.length === 0 && (
        <div className="bg-white rounded-lg border border-border p-8 text-center text-muted-foreground">
          No students below {applied.threshold}% attendance in this period.
        </div>
      )}
      {data && data.length > 0 && (
        <div className="bg-white rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Students with chronic absence</caption>
            <thead className="bg-muted/40 text-left">
              <tr>
                <th scope="col" className="px-4 py-3">Student</th>
                <th scope="col" className="px-4 py-3">Section</th>
                <th scope="col" className="px-4 py-3">Attendance</th>
                <th scope="col" className="px-4 py-3">Present / absent / recorded</th>
                <th scope="col" className="px-4 py-3">In a row</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r) => (
                <tr key={r.student.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.student.name}</div>
                    <div className="text-xs text-muted-foreground">{r.student.admission_number}</div>
                  </td>
                  <td className="px-4 py-3">{sectionLabel(r.section)}</td>
                  <td className="px-4 py-3 min-w-40">
                    <div className="flex items-center gap-2">
                      <div
                        role="progressbar"
                        aria-label={`Attendance of ${r.student.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(r.percentage)}
                        className="h-2 flex-1 rounded-full bg-muted overflow-hidden"
                      >
                        <div
                          className={`h-full ${r.percentage < 50 ? 'bg-red-500' : 'bg-amber-500'}`}
                          style={{ width: `${Math.max(0, Math.min(100, r.percentage))}%` }}
                        />
                      </div>
                      <span className="w-12 text-right tabular-nums">{Math.round(r.percentage)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.days_present} / {r.days_absent} / {r.days_recorded}</td>
                  <td className="px-4 py-3">
                    {r.consecutive_absent_days > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                        {r.consecutive_absent_days} days absent in a row
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
