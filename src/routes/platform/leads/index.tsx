/** /platform/leads/: The leads list. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../../components/layouts/PlatformLayout'
import { LeadsPage } from '../../../components/platform/LeadsPage'

export const Route = createFileRoute('/platform/leads/')({
  component: () => (
    <PlatformLayout>
      <LeadsPage />
    </PlatformLayout>
  ),
})
