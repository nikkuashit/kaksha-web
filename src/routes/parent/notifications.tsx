/**
 * Parent Notifications Page
 * View all notifications for parent users
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { NotificationList } from '../../components/notifications'
import type { Notification } from '../../types/notification.types'

export const Route = createFileRoute('/parent/notifications')({
  component: ParentNotifications,
})

function ParentNotifications() {
  const navigate = useNavigate()

  const handleNotificationClick = (notification: Notification) => {
    // Navigate to related object if applicable
    if (notification.related_model && notification.related_object_id) {
      if (notification.related_model === 'workflows.Request') {
        navigate({ to: '/parent/requests', search: { id: notification.related_object_id } })
      }
    }
  }

  return (
    <ParentLayout>
      <div className="space-y-6">
        <NotificationList onNotificationClick={handleNotificationClick} />
      </div>
    </ParentLayout>
  )
}
