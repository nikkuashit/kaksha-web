/** /platform/settings: platform switches (owner only). */
import { createFileRoute } from '@tanstack/react-router'
import { SettingsPage } from '../../components/platform/SettingsPage'

export const Route = createFileRoute('/platform/settings')({
  component: () => (
    <SettingsPage />
  ),
})
