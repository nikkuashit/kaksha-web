/** /platform/usage */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { UsagePage } from '../../components/platform/UsagePage'

export const Route = createFileRoute('/platform/usage')({
  component: () => (
    <PlatformLayout>
      <UsagePage />
    </PlatformLayout>
  ),
})
