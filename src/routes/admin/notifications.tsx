/**
 * Admin Notifications Page
 * View all notifications for admin users
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { NotificationList } from '../../components/notifications'
import type { Notification } from '../../types/notification.types'

export const Route = createFileRoute('/admin/notifications')({
  component: AdminNotifications,
})

function AdminNotifications() {
  const navigate = useNavigate()

  const handleNotificationClick = (notification: Notification) => {
    // Navigate to related object if applicable
    if (notification.related_model && notification.related_object_id) {
      if (notification.related_model === 'workflows.Request') {
        navigate({ to: '/admin/requests', search: { id: notification.related_object_id } })
      }
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <NotificationList onNotificationClick={handleNotificationClick} />
      </div>
    </AdminLayout>
  )
}
