/**
 * /group - school-group (chain) overview for group_admin users.
 */
import { createFileRoute } from '@tanstack/react-router'
import { GroupLayout } from '../components/layouts/GroupLayout'
import { GroupDashboardPage } from '../components/groups/GroupDashboardPage'

export const Route = createFileRoute('/group')({
  component: GroupRoute,
})

function GroupRoute() {
  return (
    <GroupLayout>
      <GroupDashboardPage />
    </GroupLayout>
  )
}
