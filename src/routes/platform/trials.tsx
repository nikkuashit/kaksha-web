/** /platform/trials: Schools on trial. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { TrialsPage } from '../../components/platform/TrialsPage'

export const Route = createFileRoute('/platform/trials')({
  component: () => (
    <PlatformLayout>
      <TrialsPage />
    </PlatformLayout>
  ),
})
