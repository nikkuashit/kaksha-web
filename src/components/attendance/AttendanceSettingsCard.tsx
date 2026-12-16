import { useEffect, useState } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  useAttendanceModeSettings,
  useUpdateAttendanceModeSettings,
} from '../../hooks/useAttendanceSettings'
import type { AttendanceMode, AttendanceModeSettings } from '../../services/api/attendanceModesApi'
import { AttendanceModeChoice } from './AttendanceModeChoice'
import { ATTENDANCE_MODE_LABEL } from './attendanceModeOptions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'

type Draft = Omit<AttendanceModeSettings, 'mode_changed_at'>

function toDraft(s: AttendanceModeSettings): Draft {
  return {
    mode: s.mode,
    daily_present_threshold_percent: s.daily_present_threshold_percent,
    allow_backdated_entry: s.allow_backdated_entry,
    max_backdated_days: s.max_backdated_days,
    notify_parents_on_absent: s.notify_parents_on_absent,
    low_attendance_threshold: s.low_attendance_threshold,
  }
}

const inputClass = 'w-24 px-3 py-2 border border-border rounded-lg text-sm'

export function AttendanceSettingsCard() {
  const { data, isLoading, isError, refetch } = useAttendanceModeSettings()
  const update = useUpdateAttendanceModeSettings()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [pendingMode, setPendingMode] = useState<AttendanceMode | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [changedTo, setChangedTo] = useState<AttendanceMode | null>(null)

  useEffect(() => {
    if (data) {setDraft(toDraft(data))}
  }, [data])

  if (isLoading) {
    return (
      <div role="status" className="bg-white rounded-lg border border-border p-6 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading attendance settings...
      </div>
    )
  }
  if (isError || !data || !draft) {
    return (
      <div role="alert" className="bg-white rounded-lg border border-border p-6 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-destructive" />
        <span>Could not load attendance settings.</span>
        <button onClick={() => void refetch()} className="ml-auto text-sm font-medium text-primary hover:underline">
          Retry
        </button>
      </div>
    )
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft({ ...draft, [key]: value })

  const requestModeChange = (mode: AttendanceMode) => {
    if (mode === data.mode) {
      set('mode', mode)
      return
    }
    setPendingMode(mode)
  }

  const confirmModeChange = async () => {
    if (!pendingMode) {return}
    try {
      const res = await update.mutateAsync({ mode: pendingMode })
      toast.success(`Attendance is now taken: ${ATTENDANCE_MODE_LABEL[pendingMode]}`)
      setPendingMode(null)
      // The API's warning (e.g. what happens to today's marks) is shown until acknowledged
      if (res.warning) {
        setWarning(res.warning)
        setChangedTo(pendingMode)
      }
    } catch {
      toast.error('Could not change the attendance mode. Please try again.')
      setPendingMode(null)
    }
  }

  const save = async () => {
    const { mode: _mode, ...rest } = draft
    try {
      await update.mutateAsync(rest)
      toast.success('Attendance settings saved')
    } catch {
      toast.error('Could not save attendance settings. Please try again.')
    }
  }

  const dirty = JSON.stringify(toDraft(data)) !== JSON.stringify(draft)

  return (
    <section aria-labelledby="attendance-settings-title" className="bg-white rounded-lg border border-border p-6 space-y-6">
      <div>
        <h2 id="attendance-settings-title" className="text-xl font-semibold text-foreground">Attendance</h2>
        <p className="text-sm text-muted-foreground">You can change how attendance is taken at any time.</p>
      </div>

      <AttendanceModeChoice
        value={data.mode}
        onChange={requestModeChange}
        name="settings_attendance_mode"
        disabled={update.isPending}
      />

      {data.mode === 'period' && (
        <div className="space-y-1">
          <label htmlFor="present-threshold" className="block text-sm font-medium text-foreground">
            Present threshold: {draft.daily_present_threshold_percent}%
          </label>
          <input
            id="present-threshold"
            type="range"
            min={1}
            max={100}
            step={5}
            value={draft.daily_present_threshold_percent}
            onChange={(e) => set('daily_present_threshold_percent', Number(e.target.value))}
            className="w-full max-w-md"
          />
          <p className="text-sm text-muted-foreground">
            A student counts as present for the day when present in at least {draft.daily_present_threshold_percent}% of the periods marked.
          </p>
        </div>
      )}

      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={draft.allow_backdated_entry}
            onChange={(e) => set('allow_backdated_entry', e.target.checked)}
          />
          Allow teachers to mark attendance for past days
        </label>
        {draft.allow_backdated_entry && (
          <div className="flex items-center gap-2 pl-6 text-sm">
            <label htmlFor="max-backdated">Up to</label>
            <input
              id="max-backdated"
              type="number"
              min={1}
              max={365}
              value={draft.max_backdated_days}
              onChange={(e) => set('max_backdated_days', Number(e.target.value))}
              className={inputClass}
            />
            <span>days back</span>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={draft.notify_parents_on_absent}
            onChange={(e) => set('notify_parents_on_absent', e.target.checked)}
          />
          Notify parents when their child is marked absent
        </label>
        <p className="text-xs text-muted-foreground ml-6 -mt-1">
          When this is off, no absence notice is sent to any parent of your school.
        </p>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="low-threshold">Flag students below</label>
          <input
            id="low-threshold"
            type="number"
            min={0}
            max={100}
            value={draft.low_attendance_threshold}
            onChange={(e) => set('low_attendance_threshold', Number(e.target.value))}
            className={inputClass}
          />
          <span>% attendance</span>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => void save()}
          disabled={!dirty || update.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {update.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Save settings
        </button>
      </div>

      <AlertDialog
        open={pendingMode !== null || changedTo !== null}
        onOpenChange={(o) => {
          if (!o) {
            setPendingMode(null)
            setChangedTo(null)
            setWarning(null)
          }
        }}
      >
        <AlertDialogContent>
          {changedTo ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Attendance mode changed to {ATTENDANCE_MODE_LABEL[changedTo]}</AlertDialogTitle>
                <AlertDialogDescription>{warning}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogAction>Got it</AlertDialogAction>
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Switch to {pendingMode ? ATTENDANCE_MODE_LABEL[pendingMode] : ''}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {pendingMode === 'period'
                    ? 'Teachers will mark attendance for each period. Make sure your timetable is set up.'
                    : 'Teachers will mark attendance once a day, in the morning.'}{' '}
                  Existing records are kept.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={update.isPending}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={update.isPending}
                  onClick={(e) => {
                    e.preventDefault()
                    void confirmModeChange()
                  }}
                >
                  {update.isPending ? 'Switching...' : 'Switch mode'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
