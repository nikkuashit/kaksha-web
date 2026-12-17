/** Parent portal: how and where the school may reach me. */
import { createFileRoute } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { GuardianPreferences } from '../../components/hub/GuardianPreferences'

export const Route = createFileRoute('/parent/notifications_/preferences')({
  component: ParentPreferences,
})

function ParentPreferences() {
  return (
    <ParentLayout>
      <GuardianPreferences />
    </ParentLayout>
  )
}
