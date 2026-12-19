/** /platform/schools/<id>: one school's page. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../../components/layouts/PlatformLayout'
import { SchoolPage } from '../../../components/platform/SchoolPage'

export const Route = createFileRoute('/platform/schools/$id')({
  component: SchoolRoute,
})

function SchoolRoute() {
  const { id } = Route.useParams()
  return (
    <PlatformLayout>
      <SchoolPage id={id} />
    </PlatformLayout>
  )
}
