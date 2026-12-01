import { createFileRoute } from '@tanstack/react-router'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { WeeklyGrid } from '../../components/timetable/WeeklyGrid'
import { useMySectionWeekly } from '../../hooks/useTimetable'

export const Route = createFileRoute('/parent/child/$childId/timetable')({
  component: ChildTimetable,
})

function ChildTimetable() {
  const { childId } = Route.useParams()
  const { data, isLoading, isError, refetch } = useMySectionWeekly(childId)
  return (
    <ChildSubPage childId={childId} title="Timetable" isLoading={isLoading} isError={isError} onRetry={refetch}>
      {data && (
        <>
          <p className="text-muted-foreground">{data.section_name} - {data.template_name}</p>
          <WeeklyGrid data={data} />
        </>
      )}
    </ChildSubPage>
  )
}
