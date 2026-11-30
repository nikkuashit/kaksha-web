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

class IDCardsService {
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
