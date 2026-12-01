/**
 * Student Timetable Page
 * Read-only weekly timetable of the student's own section
 * (GET /timetable/entries/my_section_weekly/)
 */

import { createFileRoute } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { WeeklyGrid } from '../../components/timetable/WeeklyGrid'
import { useMySectionWeekly } from '../../hooks/useTimetable'

export const Route = createFileRoute('/student/timetable')({
  component: StudentTimetable,
})

function StudentTimetable() {
  const { data, isLoading, error } = useMySectionWeekly()
  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">My Timetable</h1>
          <p className="text-muted-foreground">
            {data ? `${data.section_name} - ${data.template_name}` : 'Your weekly class schedule'}
          </p>
        </div>
        {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {error && (
          <p className="text-sm text-destructive">
            Your timetable is not available yet. It appears once you are placed in a section and the school publishes a timetable.
          </p>
        )}
        {data && <WeeklyGrid data={data} />}
      </div>
    </StudentLayout>
  )
}
