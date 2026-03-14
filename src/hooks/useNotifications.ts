/**
 * Notification Hook
 *
 * Provides notification state management and polling functionality.
 */

import { useState, useEffect, useCallback } from 'react'
import {
  notificationApi,
  startNotificationPolling,
  stopNotificationPolling,
} from '../services/api/notificationApi'
import type {
  Notification,
  NotificationSummary,
} from '../types/notification.types'

interface UseNotificationsOptions {
  autoRefresh?: boolean
  refreshInterval?: number
}

interface UseNotificationsReturn {
  notifications: Notification[]
  unreadCount: number
  summary: NotificationSummary | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  clearAll: () => Promise<void>
}

export function useNotifications(
  options: UseNotificationsOptions = {}
): UseNotificationsReturn {
  const { autoRefresh = true, refreshInterval = 30000 } = options

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [summary, setSummary] = useState<NotificationSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNotifications = useCallback(async () => {
    console.log('[useNotifications] fetchNotifications called')
    try {
      setLoading(true)
      setError(null)

      console.log('[useNotifications] Making API calls...')
      const [notifResponse, summaryResponse] = await Promise.all([
        notificationApi.getNotifications({ in_app_only: true, page_size: 50 }),
        notificationApi.getNotificationSummary(),
      ])
      console.log('[useNotifications] API responses:', { notifResponse, summaryResponse })

      setNotifications(notifResponse.results)
      setSummary(summaryResponse)
      setUnreadCount(summaryResponse.unread)
    } catch (err) {
      console.error('[useNotifications] Error fetching notifications:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  const markAsRead = useCallback(async (id: string) => {
    try {
      await notificationApi.markNotificationRead(id)

      // Update local state
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
        )
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))

      if (summary) {
        setSummary({
          ...summary,
          unread: Math.max(0, summary.unread - 1),
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark notification as read')
    }
  }, [summary])

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationApi.markAllNotificationsRead()

      // Update local state
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      )
      setUnreadCount(0)

      if (summary) {
        setSummary({
          ...summary,
          unread: 0,
          by_priority: {
            urgent: 0,
            high: 0,
            normal: 0,
            low: 0,
          },
          recent_unread: [],
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all notifications as read')
    }
  }, [summary])

  const clearAll = useCallback(async () => {
    try {
      await notificationApi.clearAllNotifications()

      // Remove read notifications from local state
      setNotifications((prev) => prev.filter((n) => !n.is_read))

      // Refresh to get accurate counts
      await fetchNotifications()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear notifications')
    }
  }, [fetchNotifications])

  // Initial fetch
  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  // Auto-refresh polling
  useEffect(() => {
    if (!autoRefresh) return

    const handleCountUpdate = (count: number) => {
      // Only refresh full list if count changed
      if (count !== unreadCount) {
        setUnreadCount(count)
        fetchNotifications()
      }
    }

    startNotificationPolling(handleCountUpdate, refreshInterval)

    return () => {
      stopNotificationPolling(handleCountUpdate)
    }
  }, [autoRefresh, refreshInterval, unreadCount, fetchNotifications])

  return {
    notifications,
    unreadCount,
    summary,
    loading,
    error,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
  }
}

// Simple hook for just the unread count (lighter weight)
export function useUnreadNotificationCount(): {
  count: number
  loading: boolean
} {
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const { unread_count } = await notificationApi.getUnreadCount()
        setCount(unread_count)
      } catch {
        // Silently fail
      } finally {
        setLoading(false)
      }
    }

    fetchCount()

    // Start polling
    startNotificationPolling((newCount) => {
      setCount(newCount)
    })

    return () => {
      stopNotificationPolling()
    }
  }, [])

  return { count, loading }
}

export default useNotifications
