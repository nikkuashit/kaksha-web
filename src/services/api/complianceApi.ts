/**
 * Compliance API: report card board/language settings, UDISE+-style export,
 * statutory student profile, TC / CC register.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type ReportCardBoard = 'generic' | 'cbse' | 'icse' | 'state'
export type ReportCardLanguage = 'en' | 'en_hi'

export const REPORT_CARD_BOARDS: ReportCardBoard[] = ['generic', 'cbse', 'icse', 'state']
export const REPORT_CARD_LANGUAGES: ReportCardLanguage[] = ['en', 'en_hi']

export interface ReportCardFormatSettings {
  report_card_board: ReportCardBoard
  report_card_language: ReportCardLanguage
}

export type SocialCategory = '' | 'general' | 'sc' | 'st' | 'obc' | 'ews' | 'other'

export interface StatutoryProfile {
  social_category: SocialCategory
  religion: string
  mother_tongue: string
  disability: string
  is_bpl: boolean
  /** Read-only here: RTE is recorded on the student's admission category. */
  is_rte: boolean
  rte_reference_no?: string
  previous_school: string
  /** Last 4 digits only; the full number is never stored. */
  aadhaar_last4?: string
  id_consent?: boolean
  id_consent_on?: string | null
  id_consent_source?: '' | 'admission_form' | 'paper' | 'other'
  id_consent_withdrawn_on?: string | null
}

export interface UdiseIssue {
  student_id: string
  name: string
  admission_number: string
  class_name: string
  section: string
  missing: string[]
  missing_labels: string[]
}

export interface UdiseValidation {
  notice: string
  total: number
  complete: number
  incomplete: number
  issues: UdiseIssue[]
}

export type CertType = 'tc' | 'cc'

export interface IssuedCertificate {
  id: string
  cert_type: CertType
  cert_type_display: string
  number: string
  serial: number
  student: string
  student_name: string
  admission_number: string
  academic_year_name: string
  issue_date: string
  reason: string
  last_class: string
  conduct: string
  remarks: string
  is_duplicate: boolean
  duplicate_of: string | null
  dues_amount: string
  dues_acknowledged: boolean
  status: 'issued' | 'cancelled'
  cancel_reason: string
}

export interface IssueCertificateInput {
  cert_type: CertType
  student: string
  issue_date?: string
  reason?: string
  last_class?: string
  conduct?: string
  remarks?: string
  acknowledge_dues?: boolean
  duplicate_of?: string | null
}

export interface SeriesInfo {
  cert_type: CertType
  academic_year: string
  academic_year_name: string
  prefix: string
  last_number: number
}

export interface RegisterFilters {
  cert_type?: CertType | ''
  status?: string
  search?: string
}

/** Raised when issuing is blocked by unpaid fees; resend with acknowledge_dues=true to proceed. */
export class FeeDuesError extends Error {
  dues: string
  constructor(dues: string) {
    super('fee_dues')
    this.dues = dues
  }
}

function clean(params: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
}

export function saveBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export const complianceApi = {
  async getFormatSettings(): Promise<ReportCardFormatSettings> {
    const { data } = await axios.get(`${API_BASE_URL}/academics/school-settings/`, { headers: authHeaders() })
    return {
      report_card_board: data.report_card_board ?? 'generic',
      report_card_language: data.report_card_language ?? 'en',
    }
  },

  async updateFormatSettings(patch: Partial<ReportCardFormatSettings>): Promise<ReportCardFormatSettings> {
    const { data } = await axios.patch(`${API_BASE_URL}/academics/school-settings/current/`, patch, {
      headers: authHeaders(),
    })
    return { report_card_board: data.report_card_board, report_card_language: data.report_card_language }
  },

  async validateUdise(params: { section?: string; grade?: string } = {}): Promise<UdiseValidation> {
    const { data } = await axios.get(`${API_BASE_URL}/compliance/udise/validate/`, {
      headers: authHeaders(),
      params: clean(params),
    })
    return data
  },

  async downloadUdise(opts: { file_format: 'csv' | 'xlsx'; only_complete?: boolean; section?: string; grade?: string }) {
    const { data } = await axios.get<Blob>(`${API_BASE_URL}/compliance/udise/export/`, {
      headers: authHeaders(),
      responseType: 'blob',
      params: clean({
        file_format: opts.file_format,
        only_complete: opts.only_complete ? '1' : undefined,
        section: opts.section,
        grade: opts.grade,
      }),
    })
    saveBlob(data, `udise_style_enrolment.${opts.file_format}`)
  },

  async getProfile(studentId: string): Promise<StatutoryProfile> {
    const { data } = await axios.get(`${API_BASE_URL}/compliance/student-profiles/${studentId}/`, {
      headers: authHeaders(),
    })
    return data
  },

  async saveProfile(studentId: string, profile: Partial<StatutoryProfile>): Promise<StatutoryProfile> {
    const { data } = await axios.put(`${API_BASE_URL}/compliance/student-profiles/${studentId}/`, profile, {
      headers: authHeaders(),
    })
    return data
  },

  async listRegister(filters: RegisterFilters = {}): Promise<IssuedCertificate[]> {
    const { data } = await axios.get(`${API_BASE_URL}/compliance/certificates/`, {
      headers: authHeaders(),
      params: clean({ ...filters, page_size: '200' }),
    })
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  async duesCheck(studentId: string): Promise<{ dues: string; has_dues: boolean }> {
    const { data } = await axios.get(`${API_BASE_URL}/compliance/certificates/dues-check/`, {
      headers: authHeaders(),
      params: { student: studentId },
    })
    return data
  },

  async issue(input: IssueCertificateInput): Promise<IssuedCertificate> {
    try {
      const { data } = await axios.post(`${API_BASE_URL}/compliance/certificates/`, input, {
        headers: authHeaders(),
      })
      return data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409 && error.response.data?.code === 'fee_dues') {
        throw new FeeDuesError(String(error.response.data.dues))
      }
      throw error
    }
  },

  async cancel(id: string, reason: string): Promise<IssuedCertificate> {
    const { data } = await axios.post(
      `${API_BASE_URL}/compliance/certificates/${id}/cancel/`,
      { reason },
      { headers: authHeaders() }
    )
    return data
  },

  async getSeries(): Promise<SeriesInfo[]> {
    const { data } = await axios.get(`${API_BASE_URL}/compliance/certificates/series/`, { headers: authHeaders() })
    return data
  },

  async setPrefix(cert_type: CertType, prefix: string): Promise<void> {
    await axios.put(
      `${API_BASE_URL}/compliance/certificates/series/`,
      { cert_type, prefix },
      { headers: authHeaders() }
    )
  },

  async downloadCertificatePdf(cert: IssuedCertificate) {
    const { data } = await axios.get<Blob>(`${API_BASE_URL}/compliance/certificates/${cert.id}/pdf/`, {
      headers: authHeaders(),
      responseType: 'blob',
    })
    saveBlob(new Blob([data], { type: 'application/pdf' }), `${cert.number}.pdf`)
  },

  async downloadRegister(file_format: 'csv' | 'xlsx', filters: RegisterFilters = {}) {
    const { data } = await axios.get<Blob>(`${API_BASE_URL}/compliance/certificates/export/`, {
      headers: authHeaders(),
      responseType: 'blob',
      params: clean({ ...filters, file_format }),
    })
    saveBlob(data, `tc_cc_register.${file_format}`)
  },
}
