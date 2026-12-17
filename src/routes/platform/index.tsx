/** /platform: the company console home for the Kaksha team. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { PlatformHome } from '../../components/platform/PlatformHome'

export const Route = createFileRoute('/platform/')({
  component: () => (
    <PlatformLayout>
      <PlatformHome />
    </PlatformLayout>
  ),
})
