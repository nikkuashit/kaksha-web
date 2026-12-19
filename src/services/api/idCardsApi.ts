/**
 * ID Cards API Service
 * Handles student ID card PDF generation
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type IDCardStatus = 'ready_to_print' | 'printed' | 'replaced' | 'revoked'

export interface IDCard {
  id: string
  student: string
  student_name: string
  admission_number: string
  card_number: string
  status: IDCardStatus
  issued_at: string
  printed_at: string | null
  printed_by_name: string | null
  print_count: number
  section_name: string | null
}

export interface BulkMarkPrintedResult {
  updated: string[]
  updated_count: number
  skipped_count: number
}

class IDCardsService {
  /** List this school's ID cards, optionally filtered by status and search text. */
  async listCards(params: { status?: IDCardStatus; search?: string } = {}): Promise<IDCard[]> {
    const response = await axios.get(`${API_BASE_URL}/id-cards/cards/`, {
      headers: getAuthHeaders(),
      params,
    })
    const data = response.data
    return Array.isArray(data) ? data : data?.results ?? []
  }

  async markPrinted(ids: string[]): Promise<BulkMarkPrintedResult> {
    const response = await axios.post(
      `${API_BASE_URL}/id-cards/cards/mark_printed/`,
      { ids },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /** Combined printable PDF for the selected cards; optionally stamps them printed. */
  async downloadCards(ids: string[], markPrinted = false, watermark?: { enabled: true; text: string }): Promise<Blob> {
    const response = await axios.post(
      `${API_BASE_URL}/id-cards/cards/download/`,
      { ids, mark_printed: markPrinted, ...(watermark ? { watermark } : {}) },
      { headers: getAuthHeaders(), responseType: 'blob' }
    )
    return response.data
  }

  async reissue(id: string): Promise<IDCard> {
    const response = await axios.post(
      `${API_BASE_URL}/id-cards/cards/${id}/reissue/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async revoke(id: string): Promise<IDCard> {
    const response = await axios.post(
      `${API_BASE_URL}/id-cards/cards/${id}/revoke/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /**
   * Generate a single student's ID card as a PDF (front, plus a back page
   * if the school has configured back-side text/signature).
   */
  async generateStudentIdCard(studentId: string): Promise<Blob> {
    const response = await axios.get(
      `${API_BASE_URL}/id-cards/students/${studentId}/generate/`,
      {
        headers: getAuthHeaders(),
        responseType: 'blob',
      }
    )
    return response.data
  }

  /**
   * Generate ID cards for every active student in a section, laid out in a
   * printable grid across one combined PDF.
   */
  async generateBulkIdCards(sectionId: string): Promise<Blob> {
    const response = await axios.post(
      `${API_BASE_URL}/id-cards/generate-bulk/`,
      { section_id: sectionId },
      {
        headers: getAuthHeaders(),
        responseType: 'blob',
      }
    )
    return response.data
  }
}

export const idCardsService = new IDCardsService()
