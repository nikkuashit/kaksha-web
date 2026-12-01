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
  MessageThreadDetail,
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

function appendAnnouncementFields(
  formData: FormData,
  data: AnnouncementCreatePayload | AnnouncementUpdatePayload
) {
  if (data.title) {formData.append('title', data.title)}
  if (data.content) {formData.append('content', data.content)}
  if (data.announcement_type) {formData.append('announcement_type', data.announcement_type)}
  if (data.priority) {formData.append('priority', data.priority)}
  if (data.target_audience) {formData.append('target_audience', data.target_audience)}
  if (data.publish_date) {formData.append('publish_date', data.publish_date)}
  if (data.expiry_date !== undefined) {formData.append('expiry_date', data.expiry_date || '')}
  data.target_grades?.forEach((gradeId) => formData.append('target_grades', gradeId))
  data.files?.forEach((file) => formData.append('files', file))
}

export async function createAnnouncement(
  data: AnnouncementCreatePayload
): Promise<Announcement> {
  const formData = new FormData()
  appendAnnouncementFields(formData, data)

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
  appendAnnouncementFields(formData, data)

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

export async function addAnnouncementAttachments(
  id: string,
  files: File[]
): Promise<Announcement> {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  const response = await axios.post(
    `${API_BASE_URL}/communications/announcements/${id}/attachments/`,
    formData,
    { headers: { ...getAuthHeaders(), 'Content-Type': 'multipart/form-data' } }
  )
  return response.data
}

export async function removeAnnouncementAttachment(
  id: string,
  attachmentId: string
): Promise<void> {
  await axios.delete(
    `${API_BASE_URL}/communications/announcements/${id}/attachments/${attachmentId}/`,
    { headers: getAuthHeaders() }
  )
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/communications/announcements/${id}/`, {
    headers: getAuthHeaders(),
  })
}

/** publish: true calls publish/, false calls unpublish/ (the API has one action for each). */
export async function publishAnnouncement(
  id: string,
  data: AnnouncementPublishPayload
): Promise<Announcement> {
  const action = data.publish ? 'publish' : 'unpublish'
  const response = await axios.post(
    `${API_BASE_URL}/communications/announcements/${id}/${action}/`,
    {},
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

function appendCircularFields(
  formData: FormData,
  data: CircularCreatePayload | CircularUpdatePayload
) {
  if (data.title) {formData.append('title', data.title)}
  if (data.category) {formData.append('category', data.category)}
  if (data.target_audience) {formData.append('target_audience', data.target_audience)}
  if (data.description !== undefined) {formData.append('description', data.description)}
  if (data.content) {formData.append('content', data.content)}
  if (data.issue_date) {formData.append('issue_date', data.issue_date)}
  if (data.expiry_date !== undefined) {formData.append('expiry_date', data.expiry_date || '')}
  if (data.requires_acknowledgment !== undefined) {
    formData.append('requires_acknowledgment', String(data.requires_acknowledgment))
  }
  if (data.pdf_attachment) {formData.append('pdf_attachment', data.pdf_attachment)}
}

export async function createCircular(data: CircularCreatePayload): Promise<Circular> {
  const formData = new FormData()
  appendCircularFields(formData, data)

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
  appendCircularFields(formData, data)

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
  const action = data.publish ? 'publish' : 'unpublish'
  const response = await axios.post(
    `${API_BASE_URL}/communications/circulars/${id}/${action}/`,
    {},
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
  const payload: Record<string, unknown> = {
    recipient: data.recipient,
    subject: data.subject,
    content: data.content,
  }
  if (data.parent_message) {payload.parent_message = data.parent_message}

  const response = await axios.post(
    `${API_BASE_URL}/communications/messages/`,
    payload,
    { headers: getAuthHeaders() }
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

/** inbox/ and sent/ return a plain list; wrap it so pages can treat it like a paged list. */
function toPage<T>(data: PaginatedResponse<T> | T[]): PaginatedResponse<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function getInbox(params?: MessagesParams): Promise<PaginatedResponse<Message>> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/inbox/`, {
    headers: getAuthHeaders(),
    params,
  })
  return toPage<Message>(response.data)
}

export async function getSentMessages(params?: MessagesParams): Promise<PaginatedResponse<Message>> {
  const response = await axios.get(`${API_BASE_URL}/communications/messages/sent/`, {
    headers: getAuthHeaders(),
    params,
  })
  return toPage<Message>(response.data)
}

/** Conversation for any message in the thread: the root message with nested `replies`. */
export async function getConversation(messageId: string): Promise<MessageThreadDetail> {
  const response = await axios.get(
    `${API_BASE_URL}/communications/messages/${messageId}/conversation/`,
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
  const response = await axios.get(`${API_BASE_URL}/communications/sms-logs/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getSMSLog(id: string): Promise<SMSLog> {
  const response = await axios.get(`${API_BASE_URL}/communications/sms-logs/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function sendSMS(data: SendSMSPayload): Promise<SMSLog> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/sms-logs/send/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function sendBulkSMS(data: BulkSMSPayload): Promise<BulkSMSResponse> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/sms-logs/send_bulk/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// EMAIL
// =============================================================================

export async function getEmailLogs(params?: EmailLogsParams): Promise<PaginatedResponse<EmailLog>> {
  const response = await axios.get(`${API_BASE_URL}/communications/email-logs/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getEmailLog(id: string): Promise<EmailLog> {
  const response = await axios.get(`${API_BASE_URL}/communications/email-logs/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function sendEmail(data: SendEmailPayload): Promise<EmailLog> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/email-logs/send/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function sendBulkEmail(data: BulkEmailPayload): Promise<BulkEmailResponse> {
  const response = await axios.post(
    `${API_BASE_URL}/communications/email-logs/send_bulk/`,
    data,
    { headers: getAuthHeaders() }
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
  addAnnouncementAttachments,
  removeAnnouncementAttachment,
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
