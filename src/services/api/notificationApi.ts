/**
 * Notification API Service
 *
 * Handles all API calls related to notifications, preferences, and templates.
 */

import axios from 'axios'
import type {
  Notification,
  NotificationPreference,
  UpdateNotificationPreferencePayload,
  NotificationSummary,
  MarkNotificationsReadPayload,
} from '../../types/notification.types'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// NOTIFICATIONS
// =============================================================================

export interface GetNotificationsParams {
  channel?: string
  status?: string
  is_read?: boolean
  event_type?: string
  priority?: string
  in_app_only?: boolean
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export async function getNotifications(
  params?: GetNotificationsParams
): Promise<PaginatedResponse<Notification>> {
  const response = await axios.get(`${API_BASE_URL}/notifications/notifications/`, {
    headers: getAuthHeaders(),
    params: {
      ...params,
      is_read: params?.is_read !== undefined ? String(params.is_read) : undefined,
      in_app_only: params?.in_app_only ? 'true' : undefined,
    },
  })
  return response.data
}

export async function getNotification(id: string): Promise<Notification> {
  const response = await axios.get(`${API_BASE_URL}/notifications/notifications/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const response = await axios.post(
    `${API_BASE_URL}/notifications/notifications/${id}/mark_read/`,
    {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function markAllNotificationsRead(
  data?: MarkNotificationsReadPayload
): Promise<{ marked_read: number }> {
  const response = await axios.post(
    `${API_BASE_URL}/notifications/notifications/mark_all_read/`,
    data ?? {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getUnreadCount(): Promise<{ unread_count: number }> {
  const response = await axios.get(
    `${API_BASE_URL}/notifications/notifications/unread_count/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getNotificationSummary(): Promise<NotificationSummary> {
  const response = await axios.get(
    `${API_BASE_URL}/notifications/notifications/summary/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function clearAllNotifications(): Promise<{ deleted: number }> {
  const response = await axios.delete(
    `${API_BASE_URL}/notifications/notifications/clear_all/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// NOTIFICATION PREFERENCES
// =============================================================================

export async function getMyNotificationPreferences(): Promise<NotificationPreference> {
  const response = await axios.get(
    `${API_BASE_URL}/notifications/preferences/me/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function updateNotificationPreferences(
  data: UpdateNotificationPreferencePayload
): Promise<NotificationPreference> {
  const response = await axios.patch(
    `${API_BASE_URL}/notifications/preferences/update_preferences/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// POLLING HELPER
// =============================================================================

let pollingInterval: NodeJS.Timeout | null = null
let pollingCallbacks: ((count: number) => void)[] = []

export function startNotificationPolling(
  callback: (count: number) => void,
  intervalMs: number = 30000
): void {
  // Add callback to list
  pollingCallbacks.push(callback)

  // If already polling, just add callback
  if (pollingInterval) return

  // Start polling
  const poll = async () => {
    try {
      const { unread_count } = await getUnreadCount()
      pollingCallbacks.forEach((cb) => cb(unread_count))
    } catch (error) {
      console.error('Notification polling failed:', error)
    }
  }

  // Initial poll
  poll()

  // Set interval
  pollingInterval = setInterval(poll, intervalMs)
}

export function stopNotificationPolling(callback?: (count: number) => void): void {
  if (callback) {
    pollingCallbacks = pollingCallbacks.filter((cb) => cb !== callback)
  } else {
    pollingCallbacks = []
  }

  // Stop polling if no more callbacks
  if (pollingCallbacks.length === 0 && pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }
}

// =============================================================================
// NOTIFICATION API OBJECT
// =============================================================================

export const notificationApi = {
  // Notifications
  getNotifications,
  getNotification,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
  getNotificationSummary,
  clearAllNotifications,

  // Preferences
  getMyNotificationPreferences,
  updateNotificationPreferences,

  // Polling
  startNotificationPolling,
  stopNotificationPolling,
}

export default notificationApi
