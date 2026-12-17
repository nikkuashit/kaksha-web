/** Admin > Communication > Alerts & reminders (the notification hub). */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { HubPage } from '../../components/hub/HubPage'

export const Route = createFileRoute('/admin/notifications_/hub')({
  component: HubRoute,
})

function HubRoute() {
  return (
    <AdminLayout>
      <HubPage />
    </AdminLayout>
  )
}
