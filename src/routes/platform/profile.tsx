/** /platform/profile: the team member's own name and password. */
import { createFileRoute } from '@tanstack/react-router'
import { MyProfilePage } from '../../components/profile/MyProfilePage'

export const Route = createFileRoute('/platform/profile')({
  component: () => (
    <MyProfilePage showPhone={false} />
  ),
})
