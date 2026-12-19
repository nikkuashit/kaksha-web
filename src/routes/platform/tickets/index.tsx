/** /platform/tickets: the support queue. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../../components/layouts/PlatformLayout'
import { TicketsPage } from '../../../components/platform/TicketsPage'

export const Route = createFileRoute('/platform/tickets/')({
  component: () => (
    <PlatformLayout>
      <TicketsPage />
    </PlatformLayout>
  ),
})
