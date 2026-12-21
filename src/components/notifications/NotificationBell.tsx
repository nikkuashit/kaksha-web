/**
 * Notification Bell Component
 *
 * Displays a bell icon with unread notification count badge.
 * Clicking opens a dropdown with recent notifications.
 */

import { useState, useRef, useEffect } from 'react'
import { Bell, CheckCheck, Trash2, X } from 'lucide-react'
import { useNotifications } from '../../hooks/useNotifications'
import { NotificationItem } from './NotificationItem'
import { useNavigate } from '@tanstack/react-router'

export function NotificationBell() {
  console.log('[NotificationBell] Component rendering')
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications()

  console.log('[NotificationBell] State:', { notifications: notifications.length, unreadCount, loading })

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNotificationClick = async (notification: typeof notifications[0]) => {
    // Mark as read
    if (!notification.is_read) {
      await markAsRead(notification.id)
    }

    // Navigate to related object if applicable
    if (notification.related_model && notification.related_object_id) {
      if (notification.related_model === 'workflows.Request') {
        // Determine the correct route based on user role
        const role = localStorage.getItem('userRole')
        let routePath: '/parent/requests/$requestId' | '/admin/requests/$requestId' | '/staff/requests/$requestId' = '/parent/requests/$requestId'
        if (role === 'school_admin' || role === 'super_admin') {
          routePath = '/admin/requests/$requestId'
        } else if (role === 'school_staff') {
          routePath = '/staff/requests/$requestId'
        }
        navigate({
          to: routePath,
          params: { requestId: notification.related_object_id }
        })
        setIsOpen(false)
      }
    }
  }

  const recentNotifications = notifications.slice(0, 5)

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          ref={dropdownRef}
          className="fixed inset-x-4 top-[4.5rem] z-50 rounded-lg border border-border bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead()}
                  className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                Loading...
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Bell className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentNotifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onClick={() => handleNotificationClick(notification)}
                    compact
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-3 border-t border-border flex items-center justify-between bg-muted/30">
              <button
                onClick={() => {
                  const role = localStorage.getItem('userRole')
                  let basePath = '/parent'
                  if (role === 'school_admin' || role === 'super_admin') {
                    basePath = '/admin'
                  } else if (role === 'school_staff') {
                    basePath = '/staff'
                  }
                  navigate({ to: `${basePath}/notifications` })
                  setIsOpen(false)
                }}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                View all notifications
              </button>
              <button
                onClick={() => clearAll()}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                title="Clear read notifications"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear read
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default NotificationBell
