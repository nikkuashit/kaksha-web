/**
 * Staff Notifications Page
 * View all notifications for staff users
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { NotificationList } from '../../components/notifications'
import type { Notification } from '../../types/notification.types'

export const Route = createFileRoute('/staff/notifications')({
  component: StaffNotifications,
})

function StaffNotifications() {
  const navigate = useNavigate()

  const handleNotificationClick = (notification: Notification) => {
    // Navigate to related object if applicable
    if (notification.related_model && notification.related_object_id) {
      if (notification.related_model === 'workflows.Request') {
        navigate({ to: '/staff/requests', search: { id: notification.related_object_id } })
      }
    }
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        <NotificationList onNotificationClick={handleNotificationClick} />
      </div>
    </StaffLayout>
  )
}
