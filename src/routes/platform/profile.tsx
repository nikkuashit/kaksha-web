/** /platform/profile: the team member's own name and password. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { MyProfilePage } from '../../components/profile/MyProfilePage'

export const Route = createFileRoute('/platform/profile')({
  component: () => (
    <PlatformLayout>
      <MyProfilePage showPhone={false} />
    </PlatformLayout>
  ),
})
