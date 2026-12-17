/** Public acknowledgement page (no login): the link inside a school alert. */
import { createFileRoute } from '@tanstack/react-router'
import { AckPage } from '../components/hub/AckPage'

export const Route = createFileRoute('/ack/$token')({
  component: AckRoute,
})

function AckRoute() {
  const { token } = Route.useParams()
  return <AckPage token={token} />
}
