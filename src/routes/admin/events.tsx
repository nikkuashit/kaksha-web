import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { EventManagement } from '../../components/admin/EventManagement'

export const Route = createFileRoute('/admin/events')({
  component: EventsPage,
})

function EventsPage() {
  return (
    <AdminLayout>
      <EventManagement />
    </AdminLayout>
  )
}
