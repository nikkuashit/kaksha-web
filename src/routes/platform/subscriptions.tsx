/** /platform/subscriptions */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { SubscriptionsPage } from '../../components/platform/SubscriptionsPage'

export const Route = createFileRoute('/platform/subscriptions')({
  component: () => (
    <PlatformLayout>
      <SubscriptionsPage />
    </PlatformLayout>
  ),
})
