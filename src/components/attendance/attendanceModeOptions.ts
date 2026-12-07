import type { AttendanceMode } from '../../services/api/attendanceModesApi'

export const ATTENDANCE_MODE_OPTIONS: {
  value: AttendanceMode
  title: string
  help: string
}[] = [
  {
    value: 'daily',
    title: 'Once a day (morning)',
    help: 'One tap per class in the morning. Simplest to run.',
  },
  {
    value: 'period',
    title: 'Every period',
    help: 'Teachers mark each period. Needs a timetable.',
  },
]

export const ATTENDANCE_MODE_LABEL: Record<AttendanceMode, string> = {
  daily: 'Once a day (morning)',
  period: 'Every period',
}
