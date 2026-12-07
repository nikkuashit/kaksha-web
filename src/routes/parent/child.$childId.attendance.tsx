import { createFileRoute } from '@tanstack/react-router'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { DaySummaryCard } from '../../components/attendance/DaySummaryCard'
import { useChildAttendance } from '../../hooks/useParentDashboard'

export const Route = createFileRoute('/parent/child/$childId/attendance')({
  component: ChildAttendance,
})

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function ChildAttendance() {
  const { childId } = Route.useParams()
  const { data, isLoading, isError, refetch } = useChildAttendance(childId)
  return (
    <ChildSubPage childId={childId} title="Attendance" isLoading={isLoading} isError={isError} onRetry={refetch}>
      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              ['Attendance', `${data.summary.attendance_percentage}%`],
              ['Present', data.summary.present],
              ['Absent', data.summary.absent],
              ['Late', data.summary.late],
              ['Excused', data.summary.excused],
            ].map(([label, value]) => (
              <Card key={label as string}>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{value}</div>
                  <div className="text-sm text-muted-foreground">{label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
          <DaySummaryCard studentId={childId} />
          <Card>
            <CardHeader><CardTitle>Monthly trend</CardTitle></CardHeader>
            <CardContent>
              {data.monthly_trend.length === 0 ? (
                <p className="text-sm text-muted-foreground">No attendance recorded yet.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.monthly_trend.map((m) => (
                    <li key={m.month} className="flex justify-between py-2">
                      <span>{MONTHS[m.month - 1] ?? m.month}</span>
                      <span>{m.present}/{m.total} days ({m.percentage}%)</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent absences</CardTitle></CardHeader>
            <CardContent>
              {data.recent_absences.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent absences.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.recent_absences.map((a, i) => (
                    <li key={`${a.date}-${i}`} className="flex justify-between py-2">
                      <span>{a.date}</span>
                      <span className="text-muted-foreground">{a.remarks || a.session_type}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </ChildSubPage>
  )
}
