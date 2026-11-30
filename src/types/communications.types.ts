/**
 * Communications Types
 * Types for announcements, circulars, messages, and communication logs
 */

// =====================
// ENUMS & CONSTANTS
// =====================

export type AnnouncementType = 'general' | 'academic' | 'event' | 'holiday' | 'urgent' | 'exam'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'
export type TargetAudience = 'all' | 'students' | 'parents' | 'staff' | 'teachers' | 'specific_class'

export type CircularCategory = 'general' | 'academic' | 'administrative' | 'fee' | 'exam' | 'event' | 'policy'

export type MessageStatus = 'draft' | 'sent' | 'delivered' | 'read' | 'failed'

export type SMSStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'cancelled'
export type EmailStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced'

// =====================
// ANNOUNCEMENTS
// =====================

export interface Announcement {
  id: string
  title: string
  content: string
  type: AnnouncementType
  type_display: string
  priority: Priority
  priority_display: string
  target_audience: TargetAudience
  target_audience_display: string
  target_classes?: string[]
  target_class_names?: string[]
  publish_date: string
  expiry_date?: string | null
  is_published: boolean
  is_active: boolean
  show_on_dashboard: boolean
  attachments?: string[]
  attachment_urls?: string[]
  created_by: number | null
  created_by_name?: string | null
  published_by?: number | null
  published_by_name?: string | null
  published_at?: string | null
  view_count: number
  created_at: string
  updated_at: string
}

export interface AnnouncementCreatePayload {
  title: string
  content: string
  type: AnnouncementType
  priority?: Priority
  target_audience: TargetAudience
  target_classes?: string[]
  publish_date?: string
  expiry_date?: string | null
  show_on_dashboard?: boolean
  attachments?: File[]
}

export interface AnnouncementUpdatePayload extends Partial<AnnouncementCreatePayload> {
  is_active?: boolean
}

export interface AnnouncementPublishPayload {
  publish: boolean
}

// =====================
// CIRCULARS
// =====================

export interface Circular {
  id: string
  title: string
  circular_number: string
  category: CircularCategory
  category_display: string
  description?: string
  content?: string
  pdf_attachment?: string
  pdf_url?: string
  issue_date: string
  expiry_date?: string | null
  is_published: boolean
  is_active: boolean
  target_audience: TargetAudience
  target_audience_display: string
  target_classes?: string[]
  target_class_names?: string[]
  requires_acknowledgment: boolean
  acknowledgment_count: number
  total_recipients: number
  created_by: number | null
  created_by_name?: string | null
  published_by?: number | null
  published_by_name?: string | null
  published_at?: string | null
  created_at: string
  updated_at: string
}

export interface CircularCreatePayload {
  title: string
  circular_number?: string
  category: CircularCategory
  description?: string
  content?: string
  pdf_attachment?: File
  issue_date?: string
  expiry_date?: string | null
  target_audience: TargetAudience
  target_classes?: string[]
  requires_acknowledgment?: boolean
}

export interface CircularUpdatePayload extends Partial<CircularCreatePayload> {
  is_active?: boolean
}

export interface CircularPublishPayload {
  publish: boolean
}

export interface CircularAcknowledgment {
  id: string
  circular: string
  circular_title: string
  user: number
  user_name: string
  acknowledged_at: string
  comments?: string
}

// =====================
// MESSAGES
// =====================

export interface Message {
  id: string
  sender: number
  sender_name: string
  sender_role?: string
  recipient: number
  recipient_name: string
  recipient_role?: string
  subject: string
  content: string
  is_read: boolean
  read_at?: string | null
  parent_message?: string | null
  thread_id?: string
  attachments?: string[]
  attachment_urls?: string[]
  status: MessageStatus
  status_display: string
  created_at: string
  updated_at: string
}

export interface MessageCreatePayload {
  recipient: number
  subject: string
  content: string
  parent_message?: string | null
  attachments?: File[]
}

export interface MessageThread {
  thread_id: string
  subject: string
  participants: Array<{
    id: number
    name: string
    role?: string
  }>
  last_message: Message
  unread_count: number
  message_count: number
  created_at: string
  updated_at: string
}

// =====================
// SMS LOGS
// =====================

export interface SMSLog {
  id: string
  recipient_phone: string
  recipient_name?: string
  recipient_user?: number
  message: string
  status: SMSStatus
  status_display: string
  sent_at?: string | null
  delivered_at?: string | null
  failed_at?: string | null
  error_message?: string | null
  sms_provider: string
  sms_id?: string | null
  cost?: number
  created_by: number | null
  created_by_name?: string | null
  created_at: string
  updated_at: string
}

export interface SendSMSPayload {
  recipient_phone: string
  recipient_user?: number
  message: string
}

export interface BulkSMSPayload {
  recipients: Array<{
    phone: string
    user_id?: number
  }>
  message: string
  target_audience?: TargetAudience
  target_classes?: string[]
}

export interface BulkSMSResponse {
  total: number
  sent: number
  failed: number
  sms_logs: string[]
  errors?: string[]
}

// =====================
// EMAIL LOGS
// =====================

export interface EmailLog {
  id: string
  recipient_email: string
  recipient_name?: string
  recipient_user?: number
  subject: string
  body: string
  html_body?: string
  status: EmailStatus
  status_display: string
  sent_at?: string | null
  delivered_at?: string | null
  failed_at?: string | null
  bounced_at?: string | null
  error_message?: string | null
  email_provider: string
  email_id?: string | null
  attachments?: string[]
  attachment_urls?: string[]
  created_by: number | null
  created_by_name?: string | null
  created_at: string
  updated_at: string
}

export interface SendEmailPayload {
  recipient_email: string
  recipient_user?: number
  subject: string
  body: string
  html_body?: string
  attachments?: File[]
}

export interface BulkEmailPayload {
  recipients: Array<{
    email: string
    user_id?: number
  }>
  subject: string
  body: string
  html_body?: string
  target_audience?: TargetAudience
  target_classes?: string[]
  attachments?: File[]
}

export interface BulkEmailResponse {
  total: number
  sent: number
  failed: number
  email_logs: string[]
  errors?: string[]
}

// =====================
// PAGINATION & FILTERS
// =====================

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface AnnouncementsParams {
  type?: AnnouncementType
  priority?: Priority
  target_audience?: TargetAudience
  is_published?: boolean
  is_active?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface CircularsParams {
  category?: CircularCategory
  target_audience?: TargetAudience
  is_published?: boolean
  is_active?: boolean
  requires_acknowledgment?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface MessagesParams {
  status?: MessageStatus
  is_read?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface SMSLogsParams {
  status?: SMSStatus
  recipient_phone?: string
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface EmailLogsParams {
  status?: EmailStatus
  recipient_email?: string
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

// =====================
// STATISTICS
// =====================

export interface CommunicationsStats {
  announcements: {
    total: number
    published: number
    active: number
    by_type: Record<AnnouncementType, number>
    by_priority: Record<Priority, number>
  }
  circulars: {
    total: number
    published: number
    pending_acknowledgment: number
    by_category: Record<CircularCategory, number>
  }
  messages: {
    total: number
    unread: number
    sent: number
    received: number
    by_status: Record<MessageStatus, number>
  }
  sms: {
    total: number
    sent: number
    delivered: number
    failed: number
    total_cost: number
  }
  email: {
    total: number
    sent: number
    delivered: number
    failed: number
    bounced: number
  }
}
