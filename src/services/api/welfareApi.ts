/**
 * Admission category / RTE tags, scholarships and the scholarship + RTE report.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function rows<T>(data: unknown): T[] {
  if (Array.isArray(data)) {return data as T[]}
  const results = (data as { results?: T[] } | null)?.results
  return Array.isArray(results) ? results : []
}

export const ADMISSION_CATEGORIES = ['general', 'rte', 'staff_ward', 'sibling', 'sports_quota', 'other'] as const
export type AdmissionCategory = (typeof ADMISSION_CATEGORIES)[number]

export interface StudentCategory {
  id?: string
  student: string
  category: AdmissionCategory
  is_rte: boolean
  rte_reference_no: string
  remarks: string
}

export const EMPTY_CATEGORY: Omit<StudentCategory, 'student'> = {
  category: 'general',
  is_rte: false,
  rte_reference_no: '',
  remarks: '',
}

/** Client-side check mirroring the API: an RTE student needs the allotment reference. */
export function categoryError(c: Pick<StudentCategory, 'category' | 'is_rte' | 'rte_reference_no'>): string | null {
  if ((c.category === 'rte' || c.is_rte) && !c.rte_reference_no.trim()) {
    return 'rteReferenceRequired'
  }
  return null
}

export type ScholarshipType = 'percentage' | 'fixed'
export interface Scholarship {
  id: string
  name: string
  sponsor: string
  scholarship_type: ScholarshipType
  value: string
  applicable_fee_heads: string[]
  valid_from: string | null
  valid_to: string | null
  description: string
  is_active: boolean
  award_count: number
}
export type ScholarshipInput = Partial<Omit<Scholarship, 'id' | 'award_count'>>

export type AwardStatus = 'pending' | 'active' | 'suspended' | 'revoked'
export interface Award {
  id: string
  student: string
  student_name: string
  admission_number: string
  grade_name: string
  scholarship: string
  scholarship_name: string
  scholarship_type: ScholarshipType
  value: string | null
  effective_value: string
  status: AwardStatus
  remarks: string
  applied_total: string
  invoice_summary?: { applied_invoices?: number; skipped_paid_invoices?: number; removed_lines?: number; kept_on_paid_invoices?: number } | null
}

export interface WelfareReportRow {
  grade: string
  students: number
  rte_students: number
  quota_students: number
  scholarship_students: number
  scholarship_awards: number
  scholarship_amount: string
}
export interface WelfareReport {
  results: WelfareReportRow[]
  totals: Omit<WelfareReportRow, 'grade'>
  category_counts: Record<string, number>
}

export const welfareApi = {
  async getCategory(studentId: string): Promise<StudentCategory | null> {
    const r = await axios.get(`${API_BASE_URL}/welfare/student-categories/`, { headers: headers(), params: { student: studentId } })
    return rows<StudentCategory>(r.data)[0] ?? null
  },
  async saveCategory(studentId: string, value: Omit<StudentCategory, 'student' | 'id'>): Promise<StudentCategory> {
    const r = await axios.post(`${API_BASE_URL}/welfare/student-categories/`, { student: studentId, ...value }, { headers: headers() })
    return r.data
  },
  async listScholarships(params: { is_active?: boolean } = {}): Promise<Scholarship[]> {
    const r = await axios.get(`${API_BASE_URL}/welfare/scholarships/`, { headers: headers(), params })
    return rows<Scholarship>(r.data)
  },
  async saveScholarship(input: ScholarshipInput, id?: string): Promise<Scholarship> {
    const r = id
      ? await axios.patch(`${API_BASE_URL}/welfare/scholarships/${id}/`, input, { headers: headers() })
      : await axios.post(`${API_BASE_URL}/welfare/scholarships/`, input, { headers: headers() })
    return r.data
  },
  async deactivateScholarship(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/welfare/scholarships/${id}/`, { headers: headers() })
  },
  async listAwards(params: { student?: string; scholarship?: string; status?: AwardStatus; search?: string } = {}): Promise<Award[]> {
    const r = await axios.get(`${API_BASE_URL}/welfare/awards/`, { headers: headers(), params })
    return rows<Award>(r.data)
  },
  async createAward(body: { student: string; scholarship: string; value?: string; remarks?: string; status?: AwardStatus }): Promise<Award> {
    const r = await axios.post(`${API_BASE_URL}/welfare/awards/`, body, { headers: headers() })
    return r.data
  },
  async revokeAward(id: string, remarks?: string): Promise<Award> {
    const r = await axios.post(`${API_BASE_URL}/welfare/awards/${id}/revoke/`, { remarks }, { headers: headers() })
    return r.data
  },
  async getReport(params: { academic_year?: string } = {}): Promise<WelfareReport> {
    const r = await axios.get(`${API_BASE_URL}/welfare/reports/summary/`, { headers: headers(), params })
    return r.data
  },
  async exportReport(params: { academic_year?: string } = {}): Promise<Blob> {
    const r = await axios.get(`${API_BASE_URL}/welfare/reports/summary/`, {
      headers: headers(), params: { ...params, export: 'csv' }, responseType: 'blob',
    })
    return r.data
  },
}
