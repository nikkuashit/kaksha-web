/** /platform/leads/<id>: one lead. */
import { createFileRoute } from '@tanstack/react-router'
import { LeadPage } from '../../../components/platform/LeadPage'

export const Route = createFileRoute('/platform/leads/$id')({
  component: LeadRoute,
})

function LeadRoute() {
  const { id } = Route.useParams()
  return (
    <LeadPage id={id} />
  )
}
