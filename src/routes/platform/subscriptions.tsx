/** /platform/subscriptions */
import { createFileRoute } from '@tanstack/react-router'
import { SubscriptionsPage } from '../../components/platform/SubscriptionsPage'

export const Route = createFileRoute('/platform/subscriptions')({
  component: () => (
    <SubscriptionsPage />
  ),
})
