/**
 * Certificate Types
 *
 * Type definitions for digital certificates with QR verification.
 *
 * Requirements (FR41-FR48):
 * - FR41-FR43: Certificate generation (bonafide, transfer, character)
 * - FR44-FR46: QR code verification
 * - FR47: Admin template configuration
 * - FR48: Track certificate operations
 */

// =============================================================================
// ENUMS
// =============================================================================

export type CertificateType =
  | 'bonafide'
  | 'transfer'
  | 'character'
  | 'leaving'
  | 'study'
  | 'fee_receipt'
  | 'admission'
  | 'custom'

export type CertificateRequestStatus =
  | 'pending'
  | 'approved'
  | 'processing'
  | 'issued'
  | 'rejected'
  | 'cancelled'

export const CERTIFICATE_TYPE_LABELS: Record<CertificateType, string> = {
  bonafide: 'Bonafide Certificate',
  transfer: 'Transfer Certificate',
  character: 'Character Certificate',
  leaving: 'Leaving Certificate',
  study: 'Study Certificate',
  fee_receipt: 'Fee Receipt',
  admission: 'Admission Letter',
  custom: 'Custom Certificate',
}

export const REQUEST_STATUS_LABELS: Record<CertificateRequestStatus, string> = {
  pending: 'Pending Approval',
  approved: 'Approved',
  processing: 'Processing',
  issued: 'Issued',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

// =============================================================================
// CERTIFICATE TEMPLATE
// =============================================================================

export interface SignatureLine {
  title: string
  name: string
}

export interface StyleConfig {
  fontFamily?: string
  fontSize?: number
  headerColor?: string
  borderStyle?: string
  [key: string]: string | number | boolean | undefined
}

export interface CertificateTemplate {
  id: string
  name: string
  certificate_type: CertificateType
  certificate_type_display: string
  header_text: string
  body_template: string
  footer_text: string
  style_config: StyleConfig
  include_school_logo: boolean
  include_school_seal: boolean
  include_qr_code: boolean
  signature_lines: SignatureLine[]
  number_prefix: string
  number_format: string
  validity_days: number | null
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: number | null
  created_by_name: string | null
}

export interface CertificateTemplateListItem {
  id: string
  name: string
  certificate_type: CertificateType
  certificate_type_display: string
  is_active: boolean
  validity_days: number | null
  created_at: string
}

export interface CreateCertificateTemplatePayload {
  name: string
  certificate_type: CertificateType
  header_text?: string
  body_template: string
  footer_text?: string
  style_config?: StyleConfig
  include_school_logo?: boolean
  include_school_seal?: boolean
  include_qr_code?: boolean
  signature_lines?: SignatureLine[]
  number_prefix?: string
  number_format?: string
  validity_days?: number | null
  is_active?: boolean
}

export interface UpdateCertificateTemplatePayload
  extends Partial<CreateCertificateTemplatePayload> {}

// =============================================================================
// CERTIFICATE REQUEST
// =============================================================================

export interface CertificateRequest {
  id: string
  student: string
  student_name: string
  student_admission_number: string
  template: string
  certificate_type: CertificateType
  certificate_type_display: string
  purpose: string
  additional_info: Record<string, unknown>
  status: CertificateRequestStatus
  status_display: string
  requested_by: number
  requested_by_name: string | null
  requested_at: string
  approved_by: number | null
  approved_by_name: string | null
  approved_at: string | null
  rejection_reason: string
  certificate: string | null
  certificate_number: string | null
  updated_at: string
}

export interface CertificateRequestListItem {
  id: string
  student: string
  student_name: string
  template: string
  certificate_type: CertificateType
  certificate_type_display: string
  status: CertificateRequestStatus
  status_display: string
  purpose: string
  requested_by: number
  requested_by_name: string | null
  requested_at: string
}

export interface CreateCertificateRequestPayload {
  student: string
  template: string
  purpose: string
  additional_info?: Record<string, unknown>
}

export interface ApproveRequestPayload {
  issue_now?: boolean
}

export interface RejectRequestPayload {
  reason?: string
}

// =============================================================================
// CERTIFICATE
// =============================================================================

export interface Certificate {
  id: string
  certificate_number: string
  verification_code: string
  student: string
  student_name: string
  student_admission_number: string
  template: string
  certificate_type: CertificateType
  certificate_type_display: string
  content_data: Record<string, unknown>
  rendered_content: string
  qr_code_image: string // Base64 encoded
  verification_url: string
  issued_date: string
  valid_until: string | null
  is_valid: boolean
  is_expired: boolean
  revoked_at: string | null
  revoked_by: number | null
  revoked_by_name: string | null
  revocation_reason: string
  issued_by: number
  issued_by_name: string | null
  verification_count: number
  last_verified_at: string | null
  created_at: string
  updated_at: string
}

export interface CertificateListItem {
  id: string
  certificate_number: string
  student: string
  student_name: string
  template: string
  certificate_type: CertificateType
  certificate_type_display: string
  issued_date: string
  valid_until: string | null
  is_valid: boolean
  is_expired: boolean
  /** Set once revoked (list endpoint includes it so the card can show the revoked state). */
  revoked_at?: string | null
  revocation_reason?: string
  verification_count: number
  created_at: string
}

export interface IssueCertificatePayload {
  student_id: string
  template_id: string
  additional_data?: Record<string, unknown>
}

export interface RevokeCertificatePayload {
  reason: string
}

// =============================================================================
// VERIFICATION
// =============================================================================

export interface VerificationResult {
  is_valid: boolean
  certificate_number?: string
  certificate_type?: CertificateType
  certificate_type_display?: string
  student_name?: string
  issued_date?: string
  valid_until?: string | null
  is_expired?: boolean
  is_revoked?: boolean
  revocation_reason?: string | null
  school_name?: string
  error?: string
  message?: string
}

export interface CertificateVerificationLog {
  id: string
  certificate: string
  certificate_number: string
  verified_at: string
  ip_address: string | null
  user_agent: string
  verified_by_user: number | null
  verification_result: boolean
  failure_reason: string
}

// =============================================================================
// STATS
// =============================================================================

export interface CertificateStats {
  total_issued: number
  valid_certificates: number
  revoked_certificates: number
  issued_today: number
  verified_today: number
  by_type: Array<{
    template__certificate_type: CertificateType
    count: number
  }>
  pending_requests: number
}

// =============================================================================
// API PARAMS
// =============================================================================

export interface CertificateTemplatesParams {
  is_active?: boolean
  certificate_type?: CertificateType
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface CertificateRequestsParams {
  status?: CertificateRequestStatus
  student?: string
  template?: string
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface CertificatesParams {
  student?: string
  template?: string
  certificate_type?: CertificateType
  is_valid?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}
