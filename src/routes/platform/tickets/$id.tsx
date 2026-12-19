/** /platform/tickets/<id>: one support conversation. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../../components/layouts/PlatformLayout'
import { TicketPage } from '../../../components/platform/TicketPage'

export const Route = createFileRoute('/platform/tickets/$id')({
  component: TicketRoute,
})

function TicketRoute() {
  const { id } = Route.useParams()
  return (
    <PlatformLayout>
      <TicketPage id={id} />
    </PlatformLayout>
  )
}
