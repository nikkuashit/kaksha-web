/** /platform/settings: platform switches (owner only). */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { SettingsPage } from '../../components/platform/SettingsPage'

export const Route = createFileRoute('/platform/settings')({
  component: () => (
    <PlatformLayout>
      <SettingsPage />
    </PlatformLayout>
  ),
})
