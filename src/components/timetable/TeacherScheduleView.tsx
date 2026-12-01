import type { TeacherSchedule } from '../../types/timetable.types'

/** Day-by-day list of a teacher's periods (my_schedule / teacher_schedule response). */
export function TeacherScheduleView({ data }: { data: TeacherSchedule }) {
  if (data.schedule.length === 0) {
    return <p className="text-sm text-muted-foreground">No classes are assigned to you yet.</p>
  }
  return (
    <div className="space-y-4" data-testid="teacher-schedule">
      <p className="text-sm text-muted-foreground">{data.total_periods} periods per week</p>
      {data.schedule.map((day) => (
        <div key={day.day} className="rounded-lg border">
          <div className="border-b bg-muted/50 px-4 py-2 font-medium">{day.day_name}</div>
          <ul className="divide-y">
            {day.entries.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
                <span className="font-medium">
                  {e.period_start_time.slice(0, 5)} - {e.period_end_time.slice(0, 5)} ({e.period_name})
                </span>
                <span>
                  {e.section_name} - {e.subject_name}
                </span>
                {e.room && <span className="text-muted-foreground">Room {e.room}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
