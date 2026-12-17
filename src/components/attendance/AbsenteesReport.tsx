import { useEffect, useState } from 'react'
import { Download, Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { OnLeaveChip } from '../studentLeave/OnLeaveChip'
import { useAbsentees } from '../../hooks/useAttendanceModes'
import { useAttendanceMode } from '../../hooks/useAttendanceSettings'
import { attendanceModesApi } from '../../services/api/attendanceModesApi'
import { academicsService, type Section } from '../../services/api/academicsApi'
import { timetableService } from '../../services/api/timetableApi'
import type { Period } from '../../types/timetable.types'
import { downloadBlob } from '../../lib/csv'
import { todayIso } from '../../lib/attendanceDates'

const field = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

export function AbsenteesReport() {
  const { mode } = useAttendanceMode()
  const [date, setDate] = useState(todayIso())
  const [section, setSection] = useState('')
  const [period, setPeriod] = useState('')
  const [status, setStatus] = useState('')
  const [sections, setSections] = useState<Section[]>([])
  const [periods, setPeriods] = useState<Period[]>([])
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    academicsService.getSections({ is_active: true }).then((r) => setSections(r.results)).catch(() => undefined)
  }, [])
  useEffect(() => {
    if (mode === 'period') {timetableService.getPeriods({ is_active: true }).then(setPeriods).catch(() => undefined)}
  }, [mode])

  const filters = { date, section, period: mode === 'period' ? period : '', status }
  const { data, isLoading, isError, refetch } = useAbsentees(filters)

  const exportCsv = async () => {
    setExporting(true)
    try {
      const blob = await attendanceModesApi.downloadAbsenteesCsv(filters)
      downloadBlob(blob, `absentees-${date}.csv`)
    } catch {
      toast.error('Could not export the CSV. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-border p-4 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="abs-date" className="block text-sm font-medium mb-1.5">Date</label>
          <input id="abs-date" type="date" value={date} max={todayIso()} onChange={(e) => e.target.value && setDate(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="abs-section" className="block text-sm font-medium mb-1.5">Section</label>
          <select id="abs-section" value={section} onChange={(e) => setSection(e.target.value)} className={field}>
            <option value="">All sections</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        {mode === 'period' && (
          <div>
            <label htmlFor="abs-period" className="block text-sm font-medium mb-1.5">Period</label>
            <select id="abs-period" value={period} onChange={(e) => setPeriod(e.target.value)} className={field}>
              <option value="">All periods</option>
              {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="abs-status" className="block text-sm font-medium mb-1.5">Status</label>
          <select id="abs-status" value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
            <option value="">Absent and late</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        </div>
        <button
          onClick={() => void exportCsv()}
          disabled={exporting}
          className="ml-auto flex items-center gap-2 px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Download CSV
        </button>
      </div>

      {isLoading && (
        <div role="status" className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="sr-only">Loading absentees</span>
        </div>
      )}
      {isError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-red-700">Could not load the absentee list.</span>
          <button onClick={() => void refetch()} className="ml-auto text-sm font-medium text-red-600">Retry</button>
        </div>
      )}
      {data && data.length === 0 && (
        <div className="bg-white rounded-lg border border-border p-8 text-center text-muted-foreground">
          No absentees for these filters.
        </div>
      )}
      {data && data.length > 0 && (
        <div className="bg-white rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Absentees on {date}</caption>
            <thead className="bg-muted/40 text-left">
              <tr>
                <th scope="col" className="px-4 py-3">Student</th>
                <th scope="col" className="px-4 py-3">Admission no.</th>
                <th scope="col" className="px-4 py-3">Section</th>
                {mode === 'period' && <th scope="col" className="px-4 py-3">Period</th>}
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r, i) => (
                <tr key={`${r.student_id}-${r.period ?? ''}-${i}`}>
                  <td className="px-4 py-3 font-medium">{r.name}{r.on_leave && <OnLeaveChip className="ml-2" />}</td>
                  <td className="px-4 py-3">{r.admission_number}</td>
                  <td className="px-4 py-3">{r.section}</td>
                  {mode === 'period' && <td className="px-4 py-3">{r.period ?? '-'}</td>}
                  <td className="px-4 py-3 capitalize">{r.status}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
