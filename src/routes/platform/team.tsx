/** /platform/team: the owner manages the company team. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { TeamPage } from '../../components/platform/TeamPage'

export const Route = createFileRoute('/platform/team')({
  component: () => (
    <PlatformLayout>
      <TeamPage />
    </PlatformLayout>
  ),
})
