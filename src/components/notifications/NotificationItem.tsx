/**
 * Notification Item Component
 *
 * Displays a single notification with icon, title, body, and timestamp.
 */

import { intlLocale } from '@/lib/locale'
import {
  Bell,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  AlertCircle,
  Info,
  MessageSquare,
} from 'lucide-react'
import type { Notification, NotificationEventType } from '../../types/notification.types'

interface NotificationItemProps {
  notification: Notification
  onClick?: () => void
  compact?: boolean
}

function getNotificationIcon(eventType: NotificationEventType) {
  switch (eventType) {
    case 'request_approved':
    case 'clearance_granted':
    case 'payment_completed':
    case 'request_completed':
      return { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-100' }
    case 'request_rejected':
    case 'clearance_denied':
    case 'payment_failed':
    case 'request_cancelled':
      return { icon: XCircle, color: 'text-red-500', bg: 'bg-red-100' }
    case 'request_pending_approval':
    case 'request_pending_clearance':
    case 'clearance_pending':
    case 'payment_pending':
      return { icon: Clock, color: 'text-amber-500', bg: 'bg-amber-100' }
    case 'request_submitted':
    case 'request_bypassed':
      return { icon: FileText, color: 'text-blue-500', bg: 'bg-blue-100' }
    case 'system_alert':
      return { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-100' }
    case 'announcement':
      return { icon: MessageSquare, color: 'text-purple-500', bg: 'bg-purple-100' }
    case 'reminder':
      return { icon: Bell, color: 'text-blue-500', bg: 'bg-blue-100' }
    default:
      return { icon: Info, color: 'text-gray-500', bg: 'bg-gray-100' }
  }
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) {return 'Just now'}
  if (diffMins < 60) {return `${diffMins}m ago`}
  if (diffHours < 24) {return `${diffHours}h ago`}
  if (diffDays < 7) {return `${diffDays}d ago`}

  return date.toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
  })
}

export function NotificationItem({
  notification,
  onClick,
  compact = false,
}: NotificationItemProps) {
  const { icon: Icon, color, bg } = getNotificationIcon(notification.event_type)
  const isUnread = !notification.is_read

  return (
    <button
      onClick={onClick}
      className={`
        w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors
        ${isUnread ? 'bg-blue-50/50' : ''}
        ${compact ? 'py-2.5' : 'py-3'}
      `}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`p-2 rounded-lg shrink-0 ${bg}`}>
          <Icon className={`w-4 h-4 ${color}`} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-sm font-medium text-foreground line-clamp-1 ${
                isUnread ? 'font-semibold' : ''
              }`}
            >
              {notification.title}
            </p>
            {isUnread && (
              <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5" />
            )}
          </div>

          {!compact && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
              {notification.body}
            </p>
          )}

          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-muted-foreground">
              {formatTimeAgo(notification.created_at)}
            </span>
            {notification.priority !== 'normal' && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded ${
                  notification.priority === 'urgent'
                    ? 'bg-red-100 text-red-700'
                    : notification.priority === 'high'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {notification.priority}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}

export default NotificationItem
