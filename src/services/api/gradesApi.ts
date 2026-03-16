/**
 * Grades API Service
 * Handles all grades/exam-related API calls
 */

import axios from 'axios'
import type {
  ExamType,
  GradingScale,
  GradeRange,
  Exam,
  ExamCreatePayload,
  StudentMark,
  BulkMarksPayload,
  BulkMarksResponse,
  ExamMarksResponse,
  ClassPerformanceAnalytics,
  SubjectComparisonAnalytics,
  StudentProgressAnalytics,
  GradeDistributionAnalytics,
  MarkAuditLog,
  ExamFilters,
  GradesFilters,
} from '../../types/grades.types'
import type { PaginatedResponse } from './academicsApi'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class GradesService {
  // ===================
  // EXAM TYPES
  // ===================
  async getExamTypes(params?: { is_active?: boolean }): Promise<PaginatedResponse<ExamType>> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getExamType(id: string): Promise<ExamType> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExamType(data: Partial<ExamType>): Promise<ExamType> {
    const response = await axios.post(`${API_BASE_URL}/academics/exam-types/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExamType(id: string, data: Partial<ExamType>): Promise<ExamType> {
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
  async getGradingScales(params?: {
    is_active?: boolean
    is_default?: boolean
  }): Promise<PaginatedResponse<GradingScale>> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getGradingScale(id: string): Promise<GradingScale> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createGradingScale(data: Partial<GradingScale>): Promise<GradingScale> {
    const response = await axios.post(`${API_BASE_URL}/academics/grading-scales/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateGradingScale(id: string, data: Partial<GradingScale>): Promise<GradingScale> {
    const response = await axios.patch(`${API_BASE_URL}/academics/grading-scales/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async addGradeRange(scaleId: string, data: Partial<GradeRange>): Promise<GradeRange> {
    const response = await axios.post(`${API_BASE_URL}/academics/grading-scales/${scaleId}/add-range/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  // ===================
  // EXAMS
  // ===================
  async getExams(params?: ExamFilters): Promise<PaginatedResponse<Exam>> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getExam(id: string): Promise<Exam> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExam(data: ExamCreatePayload): Promise<Exam> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExam(id: string, data: Partial<Exam>): Promise<Exam> {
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

  async publishExam(id: string): Promise<{ message: string; exam_id: string; is_published: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/${id}/publish/`, {}, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async lockExam(id: string): Promise<{ message: string; exam_id: string; is_locked: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/${id}/lock/`, {}, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async unlockExam(id: string): Promise<{ message: string; exam_id: string; is_locked: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/${id}/unlock/`, {}, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async getMyExams(): Promise<Exam[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/my-exams/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  // ===================
  // STUDENT MARKS
  // ===================
  async getStudentMarks(params?: GradesFilters): Promise<PaginatedResponse<StudentMark>> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getStudentMark(id: string): Promise<StudentMark> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createStudentMark(data: Partial<StudentMark>): Promise<StudentMark> {
    const response = await axios.post(`${API_BASE_URL}/academics/student-marks/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateStudentMark(id: string, data: Partial<StudentMark>): Promise<StudentMark> {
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

  // ===================
  // BULK OPERATIONS
  // ===================
  async bulkUpdateMarks(payload: BulkMarksPayload): Promise<BulkMarksResponse> {
    const response = await axios.post(`${API_BASE_URL}/academics/student-marks/bulk/`, payload, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async getMarksByExam(examId: string): Promise<ExamMarksResponse> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/by-exam/`, {
      headers: getAuthHeaders(),
      params: { exam_id: examId },
    })
    return response.data
  }

  // ===================
  // ANALYTICS
  // ===================
  async getClassPerformance(params: {
    class_id: string
    academic_year?: string
    subject?: string
    exam_type?: string
  }): Promise<ClassPerformanceAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/analytics/class-performance/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getSubjectComparison(params: {
    class_id: string
    academic_year?: string
    exam_type?: string
  }): Promise<SubjectComparisonAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/analytics/subject-comparison/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getStudentProgress(
    studentId: string,
    params?: {
      academic_year?: string
      subject?: string
    }
  ): Promise<StudentProgressAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/analytics/student-progress/${studentId}/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getGradeDistribution(params?: {
    exam_id?: string
    class_id?: string
    academic_year?: string
  }): Promise<GradeDistributionAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/analytics/grade-distribution/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  // ===================
  // AUDIT LOGS
  // ===================
  async getMarkAuditLogs(params?: {
    student_mark?: string
    student?: string
    exam?: string
  }): Promise<PaginatedResponse<MarkAuditLog>> {
    const response = await axios.get(`${API_BASE_URL}/academics/mark-audit-logs/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }
}

export const gradesService = new GradesService()
