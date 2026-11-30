/**
 * Push Notifications Hook
 *
 * Custom hook for managing Firebase Cloud Messaging (FCM) push notifications.
 * Handles device token registration, topic subscriptions, and FCM status.
 *
 * Requirements (FR53-FR58):
 * - FR53: Send push notifications for critical events
 * - FR54: Notify parents when child is marked absent
 * - FR55: Send fee payment reminders
 * - FR56: Admin can send announcements
 * - FR57: Notify parents of new circulars
 */

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getMyDevices,
  registerDeviceToken,
  unregisterDeviceToken,
  subscribeToTopic,
  getFCMStatus,
  sendPushNotification,
  getPushNotificationStats,
} from '@/services/api/notificationApi'
import type {
  DeviceToken,
  RegisterDeviceTokenPayload,
  TopicSubscriptionPayload,
  SendPushNotificationPayload,
  FCMStatus,
  PushNotificationStats,
} from '@/types/notification.types'

// Query keys for cache management
const QUERY_KEYS = {
  myDevices: ['push', 'devices', 'my'],
  fcmStatus: ['push', 'fcm-status'],
  pushStats: ['push', 'stats'],
}

// =============================================================================
// DEVICE TOKEN HOOKS
// =============================================================================

/**
 * Hook for managing user's registered devices
 */
export function useMyDevices() {
  return useQuery<DeviceToken[]>({
    queryKey: QUERY_KEYS.myDevices,
    queryFn: getMyDevices,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook for registering a device token
 */
export function useRegisterDevice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RegisterDeviceTokenPayload) => registerDeviceToken(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myDevices })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.fcmStatus })
    },
  })
}

/**
 * Hook for unregistering a device token
 */
export function useUnregisterDevice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: string) => unregisterDeviceToken({ token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myDevices })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.fcmStatus })
    },
  })
}

/**
 * Hook for subscribing/unsubscribing to FCM topics
 */
export function useTopicSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: TopicSubscriptionPayload) => subscribeToTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myDevices })
    },
  })
}

/**
 * Hook for checking FCM status
 */
export function useFCMStatus() {
  return useQuery<FCMStatus>({
    queryKey: QUERY_KEYS.fcmStatus,
    queryFn: getFCMStatus,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

// =============================================================================
// ADMIN HOOKS
// =============================================================================

/**
 * Hook for sending push notifications (admin only)
 */
export function useSendPushNotification() {
  return useMutation({
    mutationFn: (data: SendPushNotificationPayload) => sendPushNotification(data),
  })
}

/**
 * Hook for getting push notification stats (admin only)
 */
export function usePushNotificationStats() {
  return useQuery<PushNotificationStats>({
    queryKey: QUERY_KEYS.pushStats,
    queryFn: getPushNotificationStats,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// =============================================================================
// COMBINED PUSH NOTIFICATION HOOK
// =============================================================================

interface UsePushNotificationsReturn {
  // State
  isRegistered: boolean
  isLoading: boolean
  fcmAvailable: boolean
  deviceCount: number
  currentToken: string | null

  // Actions
  registerToken: (token: string, options?: Partial<RegisterDeviceTokenPayload>) => Promise<void>
  unregisterToken: (token: string) => Promise<void>
  subscribeToTopic: (topic: string) => Promise<void>
  unsubscribeFromTopic: (topic: string) => Promise<void>

  // Data
  devices: DeviceToken[]
  refetchDevices: () => void
}

/**
 * Main hook for push notification management
 *
 * Usage:
 * ```tsx
 * const { registerToken, isRegistered, fcmAvailable } = usePushNotifications()
 *
 * useEffect(() => {
 *   // Get FCM token from Firebase SDK
 *   const token = await getToken(messaging)
 *   if (token) {
 *     await registerToken(token, { platform: 'web' })
 *   }
 * }, [])
 * ```
 */
export function usePushNotifications(): UsePushNotificationsReturn {
  const [currentToken, setCurrentToken] = useState<string | null>(null)

  const { data: devices = [], isLoading: devicesLoading, refetch: refetchDevices } = useMyDevices()
  const { data: fcmStatus, isLoading: statusLoading } = useFCMStatus()
  const registerMutation = useRegisterDevice()
  const unregisterMutation = useUnregisterDevice()
  const topicMutation = useTopicSubscription()

  const isLoading = devicesLoading || statusLoading
  const fcmAvailable = fcmStatus?.fcm_available ?? false
  const deviceCount = devices.length
  const isRegistered = devices.some((d) => d.is_active)

  const registerToken = useCallback(
    async (token: string, options?: Partial<RegisterDeviceTokenPayload>) => {
      await registerMutation.mutateAsync({
        token,
        platform: options?.platform ?? 'web',
        device_id: options?.device_id,
        device_name: options?.device_name,
        app_version: options?.app_version,
      })
      setCurrentToken(token)
    },
    [registerMutation]
  )

  const unregisterToken = useCallback(
    async (token: string) => {
      await unregisterMutation.mutateAsync(token)
      if (currentToken === token) {
        setCurrentToken(null)
      }
    },
    [unregisterMutation, currentToken]
  )

  const subscribeToTopicFn = useCallback(
    async (topic: string) => {
      await topicMutation.mutateAsync({ topic, action: 'subscribe' })
    },
    [topicMutation]
  )

  const unsubscribeFromTopic = useCallback(
    async (topic: string) => {
      await topicMutation.mutateAsync({ topic, action: 'unsubscribe' })
    },
    [topicMutation]
  )

  return {
    // State
    isRegistered,
    isLoading,
    fcmAvailable,
    deviceCount,
    currentToken,

    // Actions
    registerToken,
    unregisterToken,
    subscribeToTopic: subscribeToTopicFn,
    unsubscribeFromTopic,

    // Data
    devices,
    refetchDevices,
  }
}

export default usePushNotifications
