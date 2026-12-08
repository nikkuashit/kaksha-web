/**
 * Platform Admin - School groups (chains). super_admin only.
 */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PlatformGroupsPage } from '../../components/groups/PlatformGroupsPage'

export const Route = createFileRoute('/admin/groups')({
  component: GroupsAdminRoute,
})

function GroupsAdminRoute() {
  return (
    <AdminLayout>
      <PlatformGroupsPage />
    </AdminLayout>
  )
}
