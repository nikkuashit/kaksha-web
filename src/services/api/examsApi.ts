/**
 * Exams API Service
 * Handles all exam-related API calls
 */

import axios from 'axios'
import type {
  ExamType,
  ExamTypeCreate,
  ExamTypeUpdate,
  ExamTypeFilters,
  GradingScale,
  GradingScaleCreate,
  GradingScaleUpdate,
  GradingScaleFilters,
  GradeRangeCreate,
  GradeRange,
  ExamListItem,
  ExamDetail,
  ExamCreate,
  ExamUpdate,
  ExamFilters,
  StudentMark,
  StudentMarkCreate,
  StudentMarkUpdate,
  StudentMarkFilters,
  BulkMarkEntry,
  ExamMarkEntry,
  PaginatedExams,
  PaginatedStudentMarks,
} from '../../types/exams.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class ExamsService {
  // ===================
  // EXAM TYPES
  // ===================
  async getExamTypes(filters?: ExamTypeFilters): Promise<ExamType[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getExamType(id: string): Promise<ExamType> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExamType(data: ExamTypeCreate): Promise<ExamType> {
    const response = await axios.post(`${API_BASE_URL}/academics/exam-types/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExamType(id: string, data: ExamTypeUpdate): Promise<ExamType> {
    const response = await axios.patch(`${API_BASE_URL}/academics/exam-types/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteExamType(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/exam-types/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // GRADING SCALES
  // ===================
  async getGradingScales(filters?: GradingScaleFilters): Promise<GradingScale[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getGradingScale(id: string): Promise<GradingScale> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createGradingScale(data: GradingScaleCreate): Promise<GradingScale> {
    const response = await axios.post(`${API_BASE_URL}/academics/grading-scales/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateGradingScale(id: string, data: GradingScaleUpdate): Promise<GradingScale> {
    const response = await axios.patch(`${API_BASE_URL}/academics/grading-scales/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteGradingScale(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/grading-scales/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async addGradeRange(scaleId: string, data: GradeRangeCreate): Promise<GradeRange> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/grading-scales/${scaleId}/add-range/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // EXAMS
  // ===================
  async getExams(filters?: ExamFilters): Promise<PaginatedExams> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getExam(id: string): Promise<ExamDetail> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExam(data: ExamCreate): Promise<ExamListItem> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExam(id: string, data: ExamUpdate): Promise<ExamListItem> {
    const response = await axios.patch(`${API_BASE_URL}/academics/exams/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteExam(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/exams/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async getMyExams(): Promise<ExamListItem[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/my-exams/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async publishExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_published: true })
  }

  async lockExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_locked: true })
  }

  async unlockExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_locked: false })
  }

  // ===================
  // STUDENT MARKS
  // ===================
  async getStudentMarks(filters?: StudentMarkFilters): Promise<PaginatedStudentMarks> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getStudentMark(id: string): Promise<StudentMark> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createStudentMark(data: StudentMarkCreate): Promise<StudentMark> {
    const response = await axios.post(`${API_BASE_URL}/academics/student-marks/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateStudentMark(id: string, data: StudentMarkUpdate): Promise<StudentMark> {
    const response = await axios.patch(`${API_BASE_URL}/academics/student-marks/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteStudentMark(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/student-marks/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async getMarksByExam(examId: string): Promise<ExamMarkEntry[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/by-exam/`, {
      headers: getAuthHeaders(),
      params: { exam_id: examId },
    })
    return response.data
  }

  async bulkCreateMarks(
    examId: string,
    marks: BulkMarkEntry[]
  ): Promise<{ created: number; updated: number }> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/student-marks/bulk-create/`,
      {
        exam_id: examId,
        marks,
      },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // ANALYTICS & REPORTS
  // ===================
  async getExamStatistics(examId: string): Promise<{
    total_students: number
    marks_entered: number
    pending_marks: number
    average_marks: number
    highest_marks: number
    lowest_marks: number
    pass_count: number
    fail_count: number
    pass_percentage: number
  }> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/${examId}/statistics/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async getStudentReportCard(
    studentId: string,
    academicYearId: string
  ): Promise<{
    student_name: string
    roll_number: string
    class_name: string
    academic_year: string
    results: Array<{
      exam_type: string
      subjects: Array<{
        subject_name: string
        max_marks: number
        marks_obtained: number | null
        percentage: number | null
        grade: string | null
      }>
      total_percentage: number
    }>
    overall_percentage: number
    overall_grade: string | null
  }> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/student-marks/report-card/`,
      {
        headers: getAuthHeaders(),
        params: { student_id: studentId, academic_year_id: academicYearId },
      }
    )
    return response.data
  }
}

export const examsService = new ExamsService()
export default examsService
