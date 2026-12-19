/**
 * Certificates Hook
 *
 * Custom hooks for managing digital certificates with QR verification.
 *
 * Requirements (FR41-FR48):
 * - FR41-FR43: Certificate generation
 * - FR44-FR46: QR code verification
 * - FR47: Admin template configuration
 * - FR48: Track certificate operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getCertificateTemplates,
  getCertificateTemplate,
  createCertificateTemplate,
  updateCertificateTemplate,
  deleteCertificateTemplate,
  getCertificateTypes,
  getCertificateRequests,
  getCertificateRequest,
  createCertificateRequest,
  approveRequest,
  rejectRequest,
  getMyRequests,
  getPendingRequests,
  getCertificates,
  getCertificate,
  issueCertificate,
  revokeCertificate,
  downloadCertificate,
  getVerificationLogs,
  getCertificateStats,
  verifyCertificate,
} from '@/services/api/certificatesApi'
import type {
  CertificateTemplatesParams,
  CreateCertificateTemplatePayload,
  UpdateCertificateTemplatePayload,
  CertificateRequestsParams,
  CreateCertificateRequestPayload,
  ApproveRequestPayload,
  RejectRequestPayload,
  CertificatesParams,
  IssueCertificatePayload,
  RevokeCertificatePayload,
} from '@/types/certificate.types'

// =============================================================================
// QUERY KEYS
// =============================================================================

const QUERY_KEYS = {
  templates: ['certificates', 'templates'],
  templateDetail: (id: string) => ['certificates', 'templates', id],
  templateTypes: ['certificates', 'template-types'],
  requests: ['certificates', 'requests'],
  requestDetail: (id: string) => ['certificates', 'requests', id],
  myRequests: ['certificates', 'requests', 'my'],
  pendingRequests: ['certificates', 'requests', 'pending'],
  certificates: ['certificates', 'issued'],
  certificateDetail: (id: string) => ['certificates', 'issued', id],
  verificationLogs: (id: string) => ['certificates', 'issued', id, 'logs'],
  stats: ['certificates', 'stats'],
  verification: (code: string) => ['certificates', 'verify', code],
}

// =============================================================================
// TEMPLATE HOOKS
// =============================================================================

export function useCertificateTemplates(params?: CertificateTemplatesParams) {
  return useQuery({
    queryKey: [...QUERY_KEYS.templates, params],
    queryFn: () => getCertificateTemplates(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCertificateTemplate(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.templateDetail(id),
    queryFn: () => getCertificateTemplate(id),
    enabled: !!id,
  })
}

export function useCertificateTypes() {
  return useQuery({
    queryKey: QUERY_KEYS.templateTypes,
    queryFn: getCertificateTypes,
    staleTime: 30 * 60 * 1000, // Types rarely change
  })
}

export function useCreateCertificateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCertificateTemplatePayload) => createCertificateTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.templates })
    },
  })
}

export function useUpdateCertificateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCertificateTemplatePayload }) =>
      updateCertificateTemplate(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.templates })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.templateDetail(id) })
    },
  })
}

export function useDeleteCertificateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteCertificateTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.templates })
    },
  })
}

// =============================================================================
// REQUEST HOOKS
// =============================================================================

export function useCertificateRequests(params?: CertificateRequestsParams) {
  return useQuery({
    queryKey: [...QUERY_KEYS.requests, params],
    queryFn: () => getCertificateRequests(params),
    staleTime: 60 * 1000, // Requests change frequently
  })
}

export function useCertificateRequest(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.requestDetail(id),
    queryFn: () => getCertificateRequest(id),
    enabled: !!id,
  })
}

export function useMyRequests(status?: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.myRequests, status],
    queryFn: () => getMyRequests(status ? { status } : undefined),
    staleTime: 60 * 1000,
  })
}

export function usePendingRequests() {
  return useQuery({
    queryKey: QUERY_KEYS.pendingRequests,
    queryFn: getPendingRequests,
    staleTime: 60 * 1000,
  })
}

export function useCreateCertificateRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCertificateRequestPayload) => createCertificateRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requests })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myRequests })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pendingRequests })
    },
  })
}

export function useApproveRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: ApproveRequestPayload }) =>
      approveRequest(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requests })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requestDetail(id) })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pendingRequests })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.certificates })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats })
    },
  })
}

export function useRejectRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: RejectRequestPayload }) =>
      rejectRequest(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requests })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requestDetail(id) })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pendingRequests })
    },
  })
}

// =============================================================================
// CERTIFICATE HOOKS
// =============================================================================

export function useCertificatesQuery(params?: CertificatesParams) {
  return useQuery({
    queryKey: [...QUERY_KEYS.certificates, params],
    queryFn: () => getCertificates(params),
    staleTime: 2 * 60 * 1000,
  })
}

export function useCertificateDetail(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.certificateDetail(id),
    queryFn: () => getCertificate(id),
    enabled: !!id,
  })
}

export function useVerificationLogs(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.verificationLogs(id),
    queryFn: () => getVerificationLogs(id),
    enabled: !!id,
  })
}

export function useCertificateStats() {
  return useQuery({
    queryKey: QUERY_KEYS.stats,
    queryFn: getCertificateStats,
    staleTime: 2 * 60 * 1000,
  })
}

export function useIssueCertificate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: IssueCertificatePayload) => issueCertificate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.certificates })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats })
    },
  })
}

export function useRevokeCertificate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RevokeCertificatePayload }) =>
      revokeCertificate(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.certificates })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.certificateDetail(id) })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats })
    },
  })
}

export function useDownloadCertificate() {
  return useMutation({
    mutationFn: async (arg: string | { id: string; watermark?: { enabled: true; text: string } }) => {
      const { id, watermark } = typeof arg === 'string' ? { id: arg, watermark: undefined } : arg
      const blob = await downloadCertificate(id, watermark)
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `certificate-${id}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    },
  })
}

// =============================================================================
// VERIFICATION HOOKS
// =============================================================================

export function useVerifyCertificate(verificationCode: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.verification(verificationCode),
    queryFn: () => verifyCertificate(verificationCode),
    enabled: enabled && !!verificationCode,
    staleTime: 0, // Always fresh for verification
    retry: false, // Don't retry verification failures
  })
}

export function useVerifyOnDemand() {
  return useMutation({
    mutationFn: (code: string) => verifyCertificate(code),
  })
}
