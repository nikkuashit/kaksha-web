import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, AlertCircle, Save, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { usePeriodRoster } from '../../hooks/useAttendanceModes'
import { OnLeaveChip } from '../studentLeave/OnLeaveChip'
import {
  attendanceModesApi,
  type MarkStatus,
} from '../../services/api/attendanceModesApi'

export interface RosterTarget {
  sectionId: string
  sectionName: string
  periodId: string
  periodName: string
}

const STATUS_BUTTONS: { value: 'present' | 'absent' | 'late'; label: string; on: string }[] = [
  { value: 'present', label: 'Present', on: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'absent', label: 'Absent', on: 'bg-red-600 text-white border-red-600' },
  { value: 'late', label: 'Late', on: 'bg-amber-500 text-white border-amber-500' },
]

interface Props {
  target: RosterTarget
  date: string
  onBack: () => void
}

export function PeriodRoster({ target, date, onBack }: Props) {
  const qc = useQueryClient()
  const { data, isLoading, isError, refetch } = usePeriodRoster({
    section: target.sectionId,
    date,
    period: target.periodId,
  })
  const [statuses, setStatuses] = useState<Record<string, MarkStatus | null>>({})
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (data) {
      setStatuses(Object.fromEntries(data.map((s) => [s.student_id, s.status])))
      setDirty(false)
    }
  }, [data])

  const setStatus = (id: string, status: MarkStatus) => {
    setStatuses((prev) => ({ ...prev, [id]: status }))
    setDirty(true)
  }

  const markAllPresent = () => {
    if (!data) {return}
    setStatuses(Object.fromEntries(data.map((s) => [s.student_id, 'present'])))
    setDirty(true)
  }

  const markedCount = Object.values(statuses).filter((s) => s !== null && s !== undefined).length

  const save = async () => {
    const records = Object.entries(statuses)
      .filter((e): e is [string, MarkStatus] => !!e[1])
      .map(([student_id, status]) => ({ student_id, status }))
    setSaving(true)
    try {
      await attendanceModesApi.savePeriodAttendance({
        section_id: target.sectionId,
        date,
        period: target.periodId,
        attendance_records: records,
      })
      toast.success(`${target.periodName} attendance saved`)
      void qc.invalidateQueries({ queryKey: ['attendance-my-periods'] })
      void qc.invalidateQueries({ queryKey: ['attendance-period-roster'] })
      setDirty(false)
      onBack()
    } catch {
      toast.error('Failed to save attendance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back to periods"
            className="p-2 border border-border rounded-lg hover:bg-muted"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {target.sectionName} · {target.periodName}
            </h2>
            <p className="text-sm text-muted-foreground">{date}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={markAllPresent}
            disabled={!data || data.length === 0}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
          >
            <CheckCheck className="w-4 h-4" /> Mark all present
          </button>
          <button
            onClick={() => void save()}
            disabled={saving || !dirty || markedCount === 0}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {isLoading && (
        <div role="status" className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
          <span className="sr-only">Loading students</span>
        </div>
      )}
      {isError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-red-700">Could not load the class list for this period.</span>
          <button onClick={() => void refetch()} className="ml-auto text-sm font-medium text-red-600">Retry</button>
        </div>
      )}
      {data && data.length === 0 && (
        <div className="bg-white rounded-lg border border-border p-8 text-center text-muted-foreground">
          No students in this section.
        </div>
      )}
      {data && data.length > 0 && (
        <div className="bg-white rounded-lg border border-border divide-y divide-border">
          <p className="px-4 py-2 text-sm text-muted-foreground" aria-live="polite">
            Marked {markedCount}/{data.length}
          </p>
          {data.map((s) => (
            <div key={s.student_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium text-foreground">{s.name}{s.on_leave && <OnLeaveChip className="ml-2" />}</p>
                <p className="text-xs text-muted-foreground">Roll {s.roll_number}</p>
              </div>
              <div role="group" aria-label={`Attendance for ${s.name}`} className="flex gap-1">
                {STATUS_BUTTONS.map((b) => {
                  const active = statuses[s.student_id] === b.value
                  return (
                    <button
                      key={b.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatus(s.student_id, b.value)}
                      className={`px-3 py-1.5 text-sm border rounded-lg ${active ? b.on : 'bg-white text-foreground border-border hover:bg-muted'}`}
                    >
                      {b.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
