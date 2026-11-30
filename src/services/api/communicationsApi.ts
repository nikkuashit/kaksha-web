/**
 * Communications API Service
 *
 * Handles all API calls related to announcements, circulars, messages, SMS, and email.
 */

import axios from 'axios'
import type {
  Announcement,
  AnnouncementCreatePayload,
  AnnouncementUpdatePayload,
  AnnouncementPublishPayload,
  AnnouncementsParams,
  Circular,
  CircularCreatePayload,
  CircularUpdatePayload,
  CircularPublishPayload,
  CircularsParams,
  CircularAcknowledgment,
  Message,
  MessageCreatePayload,
  MessagesParams,
  MessageThread,
  SMSLog,
  SendSMSPayload,
  BulkSMSPayload,
  BulkSMSResponse,
  SMSLogsParams,
  EmailLog,
  SendEmailPayload,
  BulkEmailPayload,
  BulkEmailResponse,
  EmailLogsParams,
  PaginatedResponse,
  CommunicationsStats,
} from '../../types/communications.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// ANNOUNCEMENTS
// =============================================================================

export async function getAnnouncements(
  params?: AnnouncementsParams
): Promise<PaginatedResponse<Announcement>> {
  const response = await axios.get(`${API_BASE_URL}/communications/announcements/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getAnnouncement(id: string): Promise<Announcement> {
  const response = await axios.get(`${API_BASE_URL}/communications/announcements/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createAnnouncement(
  data: AnnouncementCreatePayload
): Promise<Announcement> {
  const formData = new FormData()

  formData.append('title', data.title)
  formData.append('content', data.content)
  formData.append('type', data.type)
  formData.append('target_audience', data.target_audience)

  if (data.priority) formData.append('priority', data.priority)
  if (data.publish_date) formData.append('publish_date', data.publish_date)
  if (data.expiry_date) formData.append('expiry_date', data.expiry_date)
  if (data.show_on_dashboard !== undefined) formData.append('show_on_dashboard', String(data.show_on_dashboard))

  if (data.target_classes && data.target_classes.length > 0) {
    data.target_classes.forEach((classId) => {
      formData.append('target_classes', classId)
    })
  }

  if (data.attachments && data.attachments.length > 0) {
    data.attachments.forEach((file) => {
      formData.append('attachments', file)
    })
  }

  const response = await axios.post(
    `${API_BASE_URL}/communications/announcements/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function updateAnnouncement(
  id: string,
  data: AnnouncementUpdatePayload
): Promise<Announcement> {
  const formData = new FormData()

  if (data.title) formData.append('title', data.title)
  if (data.content) formData.append('content', data.content)
  if (data.type) formData.append('type', data.type)
  if (data.priority) formData.append('priority', data.priority)
  if (data.target_audience) formData.append('target_audience', data.target_audience)
  if (data.publish_date) formData.append('publish_date', data.publish_date)
  if (data.expiry_date !== undefined) formData.append('expiry_date', data.expiry_date || '')
  if (data.show_on_dashboard !== undefined) formData.append('show_on_dashboard', String(data.show_on_dashboard))
  if (data.is_active !== undefined) formData.append('is_active', String(data.is_active))

  if (data.target_classes && data.target_classes.length > 0) {
    data.target_classes.forEach((classId) => {
      formData.append('target_classes', classId)
    })
  }

  if (data.attachments && data.attachments.length > 0) {
    data.attachments.forEach((file) => {
      formData.append('attachments', file)
    })
  }

  const response = await axios.patch(
    `${API_BASE_URL}/communications/announcements/${id}/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/communications/announcements/${id}/`, {
    headers: getAuthHeaders(),
  })
}

export async function publishAnnouncement(
  id: string,
  data: AnnouncementPublishPayload
): Promise<Announcement> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/announcements/${id}/publish/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getMyAnnouncements(): Promise<Announcement[]> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/announcements/my_announcements/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// CIRCULARS
// =============================================================================

export async function getCirculars(
  params?: CircularsParams
): Promise<PaginatedResponse<Circular>> {
  const response = await axios.get(`${API_BASE_URL}/communications/circulars/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getCircular(id: string): Promise<Circular> {
  const response = await axios.get(`${API_BASE_URL}/communications/circulars/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createCircular(data: CircularCreatePayload): Promise<Circular> {
  const formData = new FormData()

  formData.append('title', data.title)
  formData.append('category', data.category)
  formData.append('target_audience', data.target_audience)

  if (data.circular_number) formData.append('circular_number', data.circular_number)
  if (data.description) formData.append('description', data.description)
  if (data.content) formData.append('content', data.content)
  if (data.issue_date) formData.append('issue_date', data.issue_date)
  if (data.expiry_date) formData.append('expiry_date', data.expiry_date)
  if (data.requires_acknowledgment !== undefined) formData.append('requires_acknowledgment', String(data.requires_acknowledgment))

  if (data.target_classes && data.target_classes.length > 0) {
    data.target_classes.forEach((classId) => {
      formData.append('target_classes', classId)
    })
  }

  if (data.pdf_attachment) {
    formData.append('pdf_attachment', data.pdf_attachment)
  }

  const response = await axios.post(
    `${API_BASE_URL}/communications/circulars/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function updateCircular(
  id: string,
  data: CircularUpdatePayload
): Promise<Circular> {
  const formData = new FormData()

  if (data.title) formData.append('title', data.title)
  if (data.circular_number) formData.append('circular_number', data.circular_number)
  if (data.category) formData.append('category', data.category)
  if (data.description) formData.append('description', data.description)
  if (data.content) formData.append('content', data.content)
  if (data.target_audience) formData.append('target_audience', data.target_audience)
  if (data.issue_date) formData.append('issue_date', data.issue_date)
  if (data.expiry_date !== undefined) formData.append('expiry_date', data.expiry_date || '')
  if (data.requires_acknowledgment !== undefined) formData.append('requires_acknowledgment', String(data.requires_acknowledgment))
  if (data.is_active !== undefined) formData.append('is_active', String(data.is_active))

  if (data.target_classes && data.target_classes.length > 0) {
    data.target_classes.forEach((classId) => {
      formData.append('target_classes', classId)
    })
  }

  if (data.pdf_attachment) {
    formData.append('pdf_attachment', data.pdf_attachment)
  }

  const response = await axios.patch(
    `${API_BASE_URL}/communications/circulars/${id}/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function deleteCircular(id: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/communications/circulars/${id}/`, {
    headers: getAuthHeaders(),
  })
}

export async function publishCircular(
  id: string,
  data: CircularPublishPayload
): Promise<Circular> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/circulars/${id}/publish/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getMyCirculars(): Promise<Circular[]> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/circulars/my_circulars/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function acknowledgeCircular(
  id: string,
  comments?: string
): Promise<CircularAcknowledgment> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/circulars/${id}/acknowledge/`,
    { comments },
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getCircularAcknowledgments(
  id: string
): Promise<CircularAcknowledgment[]> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/circulars/${id}/acknowledgments/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// MESSAGES
// =============================================================================

export async function getMessages(params?: MessagesParams): Promise<PaginatedResponse<Message>> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getMessage(id: string): Promise<Message> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createMessage(data: MessageCreatePayload): Promise<Message> {
  const formData = new FormData()

  formData.append('recipient', String(data.recipient))
  formData.append('subject', data.subject)
  formData.append('content', data.content)

  if (data.parent_message) formData.append('parent_message', data.parent_message)

  if (data.attachments && data.attachments.length > 0) {
    data.attachments.forEach((file) => {
      formData.append('attachments', file)
    })
  }

  const response = await axios.post(
    `${API_BASE_URL}/communications/messages/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function markMessageRead(id: string): Promise<Message> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/messages/${id}/mark_read/`,
    {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getInbox(params?: MessagesParams): Promise<PaginatedResponse<Message>> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/inbox/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getSentMessages(params?: MessagesParams): Promise<PaginatedResponse<Message>> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/sent/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getConversation(threadId: string): Promise<Message[]> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/messages/conversation/${threadId}/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getMessageThreads(): Promise<MessageThread[]> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/messages/threads/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// SMS
// =============================================================================

export async function getSMSLogs(params?: SMSLogsParams): Promise<PaginatedResponse<SMSLog>> {
  const response = await axios.get(`${API_BASE_URL}/communications/sms/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getSMSLog(id: string): Promise<SMSLog> {
  const response = await axios.get(`${API_BASE_URL}/communications/sms/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function sendSMS(data: SendSMSPayload): Promise<SMSLog> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/sms/send/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function sendBulkSMS(data: BulkSMSPayload): Promise<BulkSMSResponse> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/sms/bulk_send/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// EMAIL
// =============================================================================

export async function getEmailLogs(params?: EmailLogsParams): Promise<PaginatedResponse<EmailLog>> {
  const response = await axios.get(`${API_BASE_URL}/communications/emails/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getEmailLog(id: string): Promise<EmailLog> {
  const response = await axios.get(`${API_BASE_URL}/communications/emails/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function sendEmail(data: SendEmailPayload): Promise<EmailLog> {
  const formData = new FormData()

  formData.append('recipient_email', data.recipient_email)
  formData.append('subject', data.subject)
  formData.append('body', data.body)

  if (data.recipient_user) formData.append('recipient_user', String(data.recipient_user))
  if (data.html_body) formData.append('html_body', data.html_body)

  if (data.attachments && data.attachments.length > 0) {
    data.attachments.forEach((file) => {
      formData.append('attachments', file)
    })
  }

  const response = await axios.post(
    `${API_BASE_URL}/communications/emails/send/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export async function sendBulkEmail(data: BulkEmailPayload): Promise<BulkEmailResponse> {
  const formData = new FormData()

  formData.append('recipients', JSON.stringify(data.recipients))
  formData.append('subject', data.subject)
  formData.append('body', data.body)

  if (data.html_body) formData.append('html_body', data.html_body)
  if (data.target_audience) formData.append('target_audience', data.target_audience)

  if (data.target_classes && data.target_classes.length > 0) {
    data.target_classes.forEach((classId) => {
      formData.append('target_classes', classId)
    })
  }

  if (data.attachments && data.attachments.length > 0) {
    data.attachments.forEach((file) => {
      formData.append('attachments', file)
    })
  }

  const response = await axios.post(
    `${API_BASE_URL}/communications/emails/bulk_send/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

// =============================================================================
// STATISTICS
// =============================================================================

export async function getCommunicationsStats(): Promise<CommunicationsStats> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/stats/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// COMMUNICATIONS API OBJECT
// =============================================================================

export const communicationsApi = {
  // Announcements
  getAnnouncements,
  getAnnouncement,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  publishAnnouncement,
  getMyAnnouncements,

  // Circulars
  getCirculars,
  getCircular,
  createCircular,
  updateCircular,
  deleteCircular,
  publishCircular,
  getMyCirculars,
  acknowledgeCircular,
  getCircularAcknowledgments,

  // Messages
  getMessages,
  getMessage,
  createMessage,
  markMessageRead,
  getInbox,
  getSentMessages,
  getConversation,
  getMessageThreads,

  // SMS
  getSMSLogs,
  getSMSLog,
  sendSMS,
  sendBulkSMS,

  // Email
  getEmailLogs,
  getEmailLog,
  sendEmail,
  sendBulkEmail,

  // Statistics
  getCommunicationsStats,
}

export default communicationsApi
