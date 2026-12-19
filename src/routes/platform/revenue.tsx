/** /platform/revenue */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { RevenuePage } from '../../components/platform/RevenuePage'

export const Route = createFileRoute('/platform/revenue')({
  component: () => (
    <PlatformLayout>
      <RevenuePage />
    </PlatformLayout>
  ),
})
