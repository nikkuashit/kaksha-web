/** /platform/funnel: Leads and onboarding funnel. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { FunnelPage } from '../../components/platform/FunnelPage'

export const Route = createFileRoute('/platform/funnel')({
  component: () => (
    <PlatformLayout>
      <FunnelPage />
    </PlatformLayout>
  ),
})
