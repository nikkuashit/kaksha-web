/** /platform/schools/<id>: one school's page. */
import { createFileRoute } from '@tanstack/react-router'
import { SchoolPage } from '../../../components/platform/SchoolPage'

export const Route = createFileRoute('/platform/schools/$id')({
  component: SchoolRoute,
})

function SchoolRoute() {
  const { id } = Route.useParams()
  return (
    <SchoolPage id={id} />
  )
}
