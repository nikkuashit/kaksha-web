/**
 * useCommunications Hook
 * React Query hooks for communications (announcements, circulars, messages, SMS, email)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  communicationsApi,
  type AnnouncementCreatePayload,
  type AnnouncementUpdatePayload,
  type AnnouncementPublishPayload,
  type AnnouncementsParams,
  type CircularCreatePayload,
  type CircularUpdatePayload,
  type CircularPublishPayload,
  type CircularsParams,
  type MessageCreatePayload,
  type MessagesParams,
  type SendSMSPayload,
  type BulkSMSPayload,
  type SMSLogsParams,
  type SendEmailPayload,
  type BulkEmailPayload,
  type EmailLogsParams,
} from '../services/api/communicationsApi'

// =====================
// ANNOUNCEMENTS
// =====================

export function useAnnouncements(params?: AnnouncementsParams) {
  return useQuery({
    queryKey: ['announcements', params],
    queryFn: () => communicationsApi.getAnnouncements(params),
  })
}

export function useAnnouncement(id: string) {
  return useQuery({
    queryKey: ['announcement', id],
    queryFn: () => communicationsApi.getAnnouncement(id),
    enabled: !!id,
  })
}

export function useMyAnnouncements() {
  return useQuery({
    queryKey: ['myAnnouncements'],
    queryFn: () => communicationsApi.getMyAnnouncements(),
  })
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: AnnouncementCreatePayload) =>
      communicationsApi.createAnnouncement(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
  })
}

export function useAddAnnouncementAttachments() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, files }: { id: string; files: File[] }) =>
      communicationsApi.addAnnouncementAttachments(id, files),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
  })
}

export function useRemoveAnnouncementAttachment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, attachmentId }: { id: string; attachmentId: string }) =>
      communicationsApi.removeAnnouncementAttachment(id, attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
  })
}

export function useUpdateAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AnnouncementUpdatePayload }) =>
      communicationsApi.updateAnnouncement(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      queryClient.invalidateQueries({ queryKey: ['announcement', variables.id] })
    },
  })
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => communicationsApi.deleteAnnouncement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
  })
}

export function usePublishAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AnnouncementPublishPayload }) =>
      communicationsApi.publishAnnouncement(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      queryClient.invalidateQueries({ queryKey: ['announcement', variables.id] })
    },
  })
}

// =====================
// CIRCULARS
// =====================

export function useCirculars(params?: CircularsParams) {
  return useQuery({
    queryKey: ['circulars', params],
    queryFn: () => communicationsApi.getCirculars(params),
  })
}

export function useCircular(id: string) {
  return useQuery({
    queryKey: ['circular', id],
    queryFn: () => communicationsApi.getCircular(id),
    enabled: !!id,
  })
}

export function useMyCirculars() {
  return useQuery({
    queryKey: ['myCirculars'],
    queryFn: () => communicationsApi.getMyCirculars(),
  })
}

export function useCreateCircular() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CircularCreatePayload) =>
      communicationsApi.createCircular(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] })
    },
  })
}

export function useUpdateCircular() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CircularUpdatePayload }) =>
      communicationsApi.updateCircular(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] })
      queryClient.invalidateQueries({ queryKey: ['circular', variables.id] })
    },
  })
}

export function useDeleteCircular() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => communicationsApi.deleteCircular(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] })
    },
  })
}

export function usePublishCircular() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CircularPublishPayload }) =>
      communicationsApi.publishCircular(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['circulars'] })
      queryClient.invalidateQueries({ queryKey: ['circular', variables.id] })
    },
  })
}

export function useAcknowledgeCircular() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, comments }: { id: string; comments?: string }) =>
      communicationsApi.acknowledgeCircular(id, comments),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['circular', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['circularAcknowledgments', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['myCirculars'] })
    },
  })
}

export function useCircularAcknowledgments(id: string) {
  return useQuery({
    queryKey: ['circularAcknowledgments', id],
    queryFn: () => communicationsApi.getCircularAcknowledgments(id),
    enabled: !!id,
  })
}

// =====================
// MESSAGES
// =====================

export function useMessages(params?: MessagesParams) {
  return useQuery({
    queryKey: ['messages', params],
    queryFn: () => communicationsApi.getMessages(params),
  })
}

export function useMessage(id: string) {
  return useQuery({
    queryKey: ['message', id],
    queryFn: () => communicationsApi.getMessage(id),
    enabled: !!id,
  })
}

export function useInbox(params?: MessagesParams) {
  return useQuery({
    queryKey: ['inbox', params],
    queryFn: () => communicationsApi.getInbox(params),
  })
}

export function useSentMessages(params?: MessagesParams) {
  return useQuery({
    queryKey: ['sentMessages', params],
    queryFn: () => communicationsApi.getSentMessages(params),
  })
}

export function useConversation(threadId: string) {
  return useQuery({
    queryKey: ['conversation', threadId],
    queryFn: () => communicationsApi.getConversation(threadId),
    enabled: !!threadId,
  })
}

export function useMessageThreads() {
  return useQuery({
    queryKey: ['messageThreads'],
    queryFn: () => communicationsApi.getMessageThreads(),
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: MessageCreatePayload) =>
      communicationsApi.createMessage(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] })
      queryClient.invalidateQueries({ queryKey: ['sentMessages'] })
      queryClient.invalidateQueries({ queryKey: ['messageThreads'] })
    },
  })
}

export function useMarkMessageRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => communicationsApi.markMessageRead(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['message', id] })
      queryClient.invalidateQueries({ queryKey: ['inbox'] })
      queryClient.invalidateQueries({ queryKey: ['messages'] })
      queryClient.invalidateQueries({ queryKey: ['messageThreads'] })
    },
  })
}

// =====================
// SMS
// =====================

export function useSMSLogs(params?: SMSLogsParams) {
  return useQuery({
    queryKey: ['smsLogs', params],
    queryFn: () => communicationsApi.getSMSLogs(params),
  })
}

export function useSMSLog(id: string) {
  return useQuery({
    queryKey: ['smsLog', id],
    queryFn: () => communicationsApi.getSMSLog(id),
    enabled: !!id,
  })
}

export function useSendSMS() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: SendSMSPayload) => communicationsApi.sendSMS(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smsLogs'] })
    },
  })
}

export function useSendBulkSMS() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BulkSMSPayload) => communicationsApi.sendBulkSMS(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smsLogs'] })
    },
  })
}

// =====================
// EMAIL
// =====================

export function useEmailLogs(params?: EmailLogsParams) {
  return useQuery({
    queryKey: ['emailLogs', params],
    queryFn: () => communicationsApi.getEmailLogs(params),
  })
}

export function useEmailLog(id: string) {
  return useQuery({
    queryKey: ['emailLog', id],
    queryFn: () => communicationsApi.getEmailLog(id),
    enabled: !!id,
  })
}

export function useSendEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: SendEmailPayload) => communicationsApi.sendEmail(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailLogs'] })
    },
  })
}

export function useSendBulkEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BulkEmailPayload) => communicationsApi.sendBulkEmail(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailLogs'] })
    },
  })
}

// =====================
// STATISTICS
// =====================

export function useCommunicationsStats() {
  return useQuery({
    queryKey: ['communicationsStats'],
    queryFn: () => communicationsApi.getCommunicationsStats(),
  })
}
