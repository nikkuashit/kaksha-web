import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/admin/timetable/matrix')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/admin/timetable/matrix"!</div>
}
