/**
 * Notification Types
 */

export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'push'

export type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed'

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent'

export type NotificationEventType =
  | 'request_submitted'
  | 'request_approved'
  | 'request_rejected'
  | 'request_pending_approval'
  | 'request_pending_clearance'
  | 'request_completed'
  | 'request_cancelled'
  | 'request_bypassed'
  | 'clearance_granted'
  | 'clearance_denied'
  | 'clearance_pending'
  | 'payment_pending'
  | 'payment_completed'
  | 'payment_failed'
  | 'announcement'
  | 'reminder'
  | 'system_alert'

// Notification
export interface Notification {
  id: string
  title: string
  body: string
  channel: NotificationChannel
  channel_display: string
  event_type: NotificationEventType
  related_model: string
  related_object_id: string | null
  status: NotificationStatus
  status_display: string
  priority: NotificationPriority
  priority_display: string
  is_read: boolean
  read_at: string | null
  sent_at: string | null
  delivered_at: string | null
  scheduled_for: string | null
  metadata: Record<string, unknown>
  template?: string
  template_name?: string
  created_at: string
  updated_at?: string
}

// Notification Preference
export type EmailFrequency = 'immediate' | 'daily_digest' | 'weekly_digest'

export interface NotificationPreference {
  id: string
  user: number
  username: string
  in_app_enabled: boolean
  email_enabled: boolean
  sms_enabled: boolean
  push_enabled: boolean
  notification_email: string
  notification_phone: string
  email_frequency: EmailFrequency
  email_frequency_display: string
  quiet_hours_enabled: boolean
  quiet_hours_start: string | null
  quiet_hours_end: string | null
  event_preferences: Record<string, Record<NotificationChannel, boolean>>
  created_at: string
  updated_at: string
}

export interface UpdateNotificationPreferencePayload {
  in_app_enabled?: boolean
  email_enabled?: boolean
  sms_enabled?: boolean
  push_enabled?: boolean
  notification_email?: string
  notification_phone?: string
  email_frequency?: EmailFrequency
  quiet_hours_enabled?: boolean
  quiet_hours_start?: string
  quiet_hours_end?: string
  event_preferences?: Record<string, Record<NotificationChannel, boolean>>
}

// Notification Template
export interface NotificationTemplate {
  id: string
  name: string
  slug: string
  event_type: NotificationEventType
  event_type_display: string
  channel: NotificationChannel
  channel_display: string
  subject: string
  body: string
  sms_body: string
  description: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// Notification Batch
export type NotificationBatchStatus = 'draft' | 'scheduled' | 'processing' | 'completed' | 'failed'

export interface NotificationBatch {
  id: string
  name: string
  description: string
  title: string
  body: string
  channel: NotificationChannel
  channel_display: string
  target_criteria: Record<string, unknown>
  status: NotificationBatchStatus
  status_display: string
  total_recipients: number
  sent_count: number
  delivered_count: number
  failed_count: number
  scheduled_for: string | null
  started_at: string | null
  completed_at: string | null
  created_by: number | null
  created_by_name: string | null
  created_at: string
  updated_at: string
}

export interface CreateNotificationBatchPayload {
  name: string
  description?: string
  title: string
  body: string
  channel: NotificationChannel
  target_criteria?: Record<string, unknown>
  scheduled_for?: string
}

// Summary
export interface NotificationSummary {
  total: number
  unread: number
  today: number
  by_priority: {
    urgent: number
    high: number
    normal: number
    low: number
  }
  recent_unread: Notification[]
}

// API Payloads
export interface MarkNotificationsReadPayload {
  notification_ids?: string[]
}
