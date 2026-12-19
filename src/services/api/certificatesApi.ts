/**
 * Certificates API Service
 *
 * Handles all API calls related to digital certificates with QR verification.
 *
 * Requirements (FR41-FR48):
 * - FR41-FR43: Certificate generation
 * - FR44-FR46: QR code verification
 * - FR47: Admin template configuration
 * - FR48: Track certificate operations
 */

import axios from 'axios'
import type {
  CertificateTemplate,
  CertificateTemplateListItem,
  CreateCertificateTemplatePayload,
  UpdateCertificateTemplatePayload,
  CertificateTemplatesParams,
  CertificateRequest,
  CertificateRequestListItem,
  CreateCertificateRequestPayload,
  ApproveRequestPayload,
  RejectRequestPayload,
  CertificateRequestsParams,
  Certificate,
  CertificateListItem,
  IssueCertificatePayload,
  RevokeCertificatePayload,
  CertificatesParams,
  VerificationResult,
  CertificateVerificationLog,
  CertificateStats,
} from '@/types/certificate.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// PAGINATED RESPONSE
// =============================================================================

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// =============================================================================
// CERTIFICATE TEMPLATES
// =============================================================================

export async function getCertificateTemplates(
  params?: CertificateTemplatesParams
): Promise<PaginatedResponse<CertificateTemplateListItem>> {
  const response = await axios.get(`${API_BASE_URL}/certificates/templates/`, {
    headers: getAuthHeaders(),
    params,
  })

  const data = response.data
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function getCertificateTemplate(id: string): Promise<CertificateTemplate> {
  const response = await axios.get(`${API_BASE_URL}/certificates/templates/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createCertificateTemplate(
  data: CreateCertificateTemplatePayload
): Promise<CertificateTemplate> {
  const response = await axios.post(`${API_BASE_URL}/certificates/templates/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function updateCertificateTemplate(
  id: string,
  data: UpdateCertificateTemplatePayload
): Promise<CertificateTemplate> {
  const response = await axios.patch(`${API_BASE_URL}/certificates/templates/${id}/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function deleteCertificateTemplate(id: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/certificates/templates/${id}/`, {
    headers: getAuthHeaders(),
  })
}

export async function getCertificateTypes(): Promise<Array<{ value: string; label: string }>> {
  const response = await axios.get(`${API_BASE_URL}/certificates/templates/types/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// CERTIFICATE REQUESTS
// =============================================================================

export async function getCertificateRequests(
  params?: CertificateRequestsParams
): Promise<PaginatedResponse<CertificateRequestListItem>> {
  const response = await axios.get(`${API_BASE_URL}/certificates/requests/`, {
    headers: getAuthHeaders(),
    params,
  })

  const data = response.data
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function getCertificateRequest(id: string): Promise<CertificateRequest> {
  const response = await axios.get(`${API_BASE_URL}/certificates/requests/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createCertificateRequest(
  data: CreateCertificateRequestPayload
): Promise<CertificateRequest> {
  const response = await axios.post(`${API_BASE_URL}/certificates/requests/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function approveRequest(
  id: string,
  data?: ApproveRequestPayload
): Promise<CertificateRequest> {
  const response = await axios.post(
    `${API_BASE_URL}/certificates/requests/${id}/approve/`,
    data ?? {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function rejectRequest(
  id: string,
  data?: RejectRequestPayload
): Promise<CertificateRequest> {
  const response = await axios.post(
    `${API_BASE_URL}/certificates/requests/${id}/reject/`,
    data ?? {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getMyRequests(
  params?: { status?: string }
): Promise<CertificateRequestListItem[]> {
  const response = await axios.get(`${API_BASE_URL}/certificates/requests/my_requests/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data
}

export async function getPendingRequests(): Promise<CertificateRequestListItem[]> {
  const response = await axios.get(`${API_BASE_URL}/certificates/requests/pending/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// CERTIFICATES
// =============================================================================

export async function getCertificates(
  params?: CertificatesParams
): Promise<PaginatedResponse<CertificateListItem>> {
  const response = await axios.get(`${API_BASE_URL}/certificates/certificates/`, {
    headers: getAuthHeaders(),
    params,
  })

  const data = response.data
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function getCertificate(id: string): Promise<Certificate> {
  const response = await axios.get(`${API_BASE_URL}/certificates/certificates/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function issueCertificate(data: IssueCertificatePayload): Promise<Certificate> {
  const response = await axios.post(`${API_BASE_URL}/certificates/certificates/issue/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function revokeCertificate(
  id: string,
  data: RevokeCertificatePayload
): Promise<Certificate> {
  const response = await axios.post(
    `${API_BASE_URL}/certificates/certificates/${id}/revoke/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function downloadCertificate(id: string, watermark?: { enabled: true; text: string }): Promise<Blob> {
  const response = await axios.get(`${API_BASE_URL}/certificates/certificates/${id}/download/`, {
    headers: getAuthHeaders(),
    responseType: 'blob',
    // a draft copy is stamped by the server on request; the stored certificate never changes
    ...(watermark ? { params: { watermark: 1, watermark_text: watermark.text } } : {}),
  })
  return response.data
}

export async function getVerificationLogs(id: string): Promise<CertificateVerificationLog[]> {
  const response = await axios.get(
    `${API_BASE_URL}/certificates/certificates/${id}/verification_logs/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function getCertificateStats(): Promise<CertificateStats> {
  const response = await axios.get(`${API_BASE_URL}/certificates/certificates/stats/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// PUBLIC VERIFICATION (No auth required)
// =============================================================================

export async function verifyCertificate(verificationCode: string): Promise<VerificationResult> {
  const response = await axios.get(`${API_BASE_URL}/certificates/verify/${verificationCode}/`)
  return response.data
}

export async function verifyCertificateByPost(
  verificationCode: string
): Promise<VerificationResult> {
  const response = await axios.post(`${API_BASE_URL}/certificates/verify/`, {
    verification_code: verificationCode,
  })
  return response.data
}

// =============================================================================
// CERTIFICATES API OBJECT
// =============================================================================

export const certificatesApi = {
  // Templates
  getCertificateTemplates,
  getCertificateTemplate,
  createCertificateTemplate,
  updateCertificateTemplate,
  deleteCertificateTemplate,
  getCertificateTypes,

  // Requests
  getCertificateRequests,
  getCertificateRequest,
  createCertificateRequest,
  approveRequest,
  rejectRequest,
  getMyRequests,
  getPendingRequests,

  // Certificates
  getCertificates,
  getCertificate,
  issueCertificate,
  revokeCertificate,
  downloadCertificate,
  getVerificationLogs,
  getCertificateStats,

  // Verification
  verifyCertificate,
  verifyCertificateByPost,
}

export default certificatesApi
