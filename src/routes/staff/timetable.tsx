/**
 * Staff Timetable Page
 * The signed-in teacher's weekly schedule (GET /timetable/entries/my_schedule/)
 */

import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { TeacherScheduleView } from '../../components/timetable/TeacherScheduleView'
import { useMySchedule } from '../../hooks/useTimetable'

export const Route = createFileRoute('/staff/timetable')({
  component: StaffTimetable,
})

function StaffTimetable() {
  const { data, isLoading, error } = useMySchedule()
  return (
    <StaffLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">My Timetable</h1>
          <p className="text-muted-foreground">Your weekly class schedule</p>
        </div>
        {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {error && (
          <p className="text-sm text-destructive">
            Your schedule is not available yet. Ask the office to set a default timetable template.
          </p>
        )}
        {data && <TeacherScheduleView data={data} />}
      </div>
    </StaffLayout>
  )
}
