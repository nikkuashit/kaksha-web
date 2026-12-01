/**
 * Communications Types
 * Types for announcements, circulars, messages, and communication logs
 */

// =====================
// ENUMS & CONSTANTS
// =====================

export type AnnouncementType = 'general' | 'academic' | 'event' | 'emergency'
export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type TargetAudience = 'all' | 'students' | 'parents' | 'staff' | 'specific_grades'

export type CircularCategory = 'academic' | 'administrative' | 'holiday' | 'exam'

export type SMSStatus = 'pending' | 'sent' | 'delivered' | 'failed'
export type EmailStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced'

// =====================
// ANNOUNCEMENTS
// =====================

export interface Announcement {
  id: string
  title: string
  content: string
  announcement_type: AnnouncementType
  announcement_type_display: string
  priority: Priority
  priority_display: string
  target_audience: TargetAudience
  target_audience_display: string
  target_grades?: string[]
  target_grade_names?: string[]
  publish_date?: string | null
  expiry_date?: string | null
  is_published: boolean
  attachments?: AnnouncementAttachment[]
  view_count: number
  created_by: number | null
  created_by_name?: string | null
  created_at: string
  updated_at: string
}

export interface AnnouncementAttachment {
  id: string
  name: string
  url: string | null
  size: number
}

/** Mirrors the API limits (ANNOUNCEMENT_ATTACHMENT_MAX_MB / _MAX_COUNT) */
export const ANNOUNCEMENT_ATTACHMENT_MAX_MB = 10
export const ANNOUNCEMENT_ATTACHMENT_MAX_COUNT = 10
export const ANNOUNCEMENT_ATTACHMENT_ACCEPT =
  '.pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx'

export interface AnnouncementCreatePayload {
  title: string
  content: string
  announcement_type: AnnouncementType
  priority?: Priority
  target_audience: TargetAudience
  /** Grade ids, used when target_audience is specific_grades */
  target_grades?: string[]
  publish_date?: string
  expiry_date?: string | null
  /** Any number of files (sent as repeated `files` fields) */
  files?: File[]
}

export interface AnnouncementUpdatePayload extends Partial<AnnouncementCreatePayload> {}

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
  pdf_attachment?: string | null
  issue_date?: string | null
  expiry_date?: string | null
  is_published: boolean
  publish_date?: string | null
  target_audience: TargetAudience
  target_audience_display: string
  requires_acknowledgment: boolean
  acknowledgment_count: number
  total_recipients: number
  created_by?: number | null
  created_by_name?: string | null
  created_at: string
  updated_at?: string
}

export interface CircularCreatePayload {
  title: string
  category: CircularCategory
  description?: string
  content?: string
  pdf_attachment?: File
  issue_date?: string
  expiry_date?: string | null
  target_audience: TargetAudience
  requires_acknowledgment?: boolean
}

export interface CircularUpdatePayload extends Partial<CircularCreatePayload> {}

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
  recipient: number
  recipient_name: string
  subject: string
  /** Present on detail and list responses */
  content: string
  is_read: boolean
  read_at?: string | null
  parent_message?: string | null
  has_replies?: boolean
  created_at: string
  updated_at?: string
}

export interface MessageCreatePayload {
  recipient: number
  subject: string
  content: string
  parent_message?: string | null
}

export interface MessageThread {
  thread_id: string
  subject: string
  participants: {
    id: number
    name: string
    role?: string
  }[]
  last_message: Partial<Message>
  unread_count: number
  message_count: number
  created_at: string
  updated_at: string
}

/** Root message of a conversation with its replies (GET messages/<id>/conversation/) */
export interface MessageThreadDetail {
  id: string
  sender: number
  sender_name: string
  recipient: number
  recipient_name: string
  subject: string
  content: string
  is_read: boolean
  read_at?: string | null
  parent_message?: string | null
  replies: Message[]
  created_at: string
  updated_at: string
}

// =====================
// SMS LOGS
// =====================

export interface SMSLog {
  id: string
  recipient_phone: string
  message: string
  status: SMSStatus
  status_display: string
  sent_at?: string | null
  provider_response?: string
  template_used?: string
  created_at: string
  updated_at?: string
}

export interface SendSMSPayload {
  recipient_phone: string
  message: string
  template_used?: string
}

export interface BulkSMSPayload {
  phone_numbers: string[]
  message: string
  template_used?: string
}

export interface BulkSMSResponse {
  message: string
  sms_logs: SMSLog[]
}

// =====================
// EMAIL LOGS
// =====================

export interface EmailLog {
  id: string
  recipient_email: string
  subject: string
  body: string
  status: EmailStatus
  status_display: string
  sent_at?: string | null
  opened_at?: string | null
  clicked_at?: string | null
  provider_response?: string
  template_used?: string
  created_at: string
  updated_at?: string
}

export interface SendEmailPayload {
  recipient_email: string
  subject: string
  body: string
  template_used?: string
}

export interface BulkEmailPayload {
  email_addresses: string[]
  subject: string
  body: string
  template_used?: string
}

export interface BulkEmailResponse {
  message: string
  email_logs: EmailLog[]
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
  announcement_type?: AnnouncementType
  priority?: Priority
  target_audience?: TargetAudience
  is_published?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface CircularsParams {
  category?: CircularCategory
  target_audience?: TargetAudience
  is_published?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface MessagesParams {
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
    by_type: Record<string, number>
    by_priority: Record<string, number>
  }
  circulars: {
    total: number
    published: number
    acknowledgments: number
    by_category: Record<string, number>
  }
  messages: {
    total: number
    unread: number
    sent: number
    received: number
  }
  sms: {
    total: number
    sent: number
    delivered: number
    failed: number
  }
  email: {
    total: number
    sent: number
    delivered: number
    failed: number
    bounced: number
  }
}
