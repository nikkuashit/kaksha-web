/**
 * Parent Notifications Page
 * View all notifications for parent users
 */

import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Settings2 } from 'lucide-react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { NotificationList } from '../../components/notifications'
import type { Notification } from '../../types/notification.types'

export const Route = createFileRoute('/parent/notifications')({
  component: ParentNotifications,
})

function ParentNotifications() {
  const navigate = useNavigate()
  const { t } = useTranslation('hub')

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
        <Link
          to="/parent/notifications/preferences"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-primary hover:underline"
        >
          <Settings2 className="w-4 h-4" aria-hidden /> {t('prefs.title')}
        </Link>
        <NotificationList onNotificationClick={handleNotificationClick} />
      </div>
    </ParentLayout>
  )
}
