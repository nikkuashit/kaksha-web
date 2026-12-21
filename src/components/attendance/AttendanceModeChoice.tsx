import type { AttendanceMode } from '../../services/api/attendanceModesApi'

import { ATTENDANCE_MODE_OPTIONS } from './attendanceModeOptions'

interface Props {
  value: AttendanceMode
  onChange: (mode: AttendanceMode) => void
  name?: string
  legend?: string
  disabled?: boolean
}

/** Two large radio cards: once a day vs every period. */
export function AttendanceModeChoice({
  value,
  onChange,
  name = 'attendance_mode',
  legend = 'How will your teachers take attendance?',
  disabled,
}: Props) {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-1 text-sm font-medium text-foreground">{legend}</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ATTENDANCE_MODE_OPTIONS.map((opt) => {
          const selected = value === opt.value
          return (
            <label
              key={opt.value}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 bg-card p-4 transition-colors focus-within:ring-2 focus-within:ring-primary/40 ${
                selected ? 'border-primary bg-primary/5' : 'border-border bg-white hover:border-primary/50'
              } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name={name}
                  value={opt.value}
                  checked={selected}
                  onChange={() => onChange(opt.value)}
                  className="h-4 w-4 accent-primary"
                />
                <span className="font-semibold text-foreground">{opt.title}</span>
              </span>
              <span className="pl-6 text-sm text-muted-foreground">{opt.help}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
