/**
 * Reports & Analytics API Service
 * Provides methods for interacting with reports and analytics endpoints
 */

import axios from 'axios'
import type {
  StudentListReport,
  StudentProfileReport,
  EnrollmentSummaryReport,
  DailyAttendanceReport,
  MonthlyAttendanceSummary,
  StudentAttendanceReport,
  LowAttendanceAlertsReport,
  FeeCollectionSummaryReport,
  PendingFeesReport,
  PaymentHistoryReport,
  DefaultersListReport,
  ExamResultsReport,
  StudentProgressReport,
  SubjectAnalysisReport,
  GradeDistributionReport,
  AdminDashboard,
  TeacherDashboard,
  QuickStats,
  StudentReportFilters,
  AttendanceReportFilters,
  FeeReportFilters,
  AcademicReportFilters,
  ExportRequest,
  ExportResponse,
} from '@/types/reports.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function buildQueryString(params: object): string {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value))
    }
  }
  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

const BASE_URL = `${API_BASE_URL}/reports`

// ===================
// STUDENT REPORTS
// ===================

export const studentReportApi = {
  async getStudentList(filters?: StudentReportFilters): Promise<StudentListReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/students/list/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getStudentProfile(studentId: string): Promise<StudentProfileReport> {
    const response = await axios.get(
      `${BASE_URL}/students/profile/${studentId}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getEnrollmentSummary(academicYearId?: string): Promise<EnrollmentSummaryReport> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/students/enrollment_summary/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },
}

// ===================
// ATTENDANCE REPORTS
// ===================

export const attendanceReportApi = {
  async getDailyReport(date?: string): Promise<DailyAttendanceReport> {
    const queryString = date ? `?date=${date}` : ''
    const response = await axios.get(
      `${BASE_URL}/attendance/daily/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getMonthlySummary(params?: { month?: number; year?: number; academic_year?: string }): Promise<MonthlyAttendanceSummary> {
    const queryString = params ? buildQueryString(params) : ''
    const response = await axios.get(
      `${BASE_URL}/attendance/monthly/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getStudentAttendance(studentId: string, filters?: AttendanceReportFilters): Promise<StudentAttendanceReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/attendance/student/${studentId}/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getLowAttendanceAlerts(filters?: AttendanceReportFilters): Promise<LowAttendanceAlertsReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/attendance/low_attendance_alerts/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },
}

// ===================
// FEE REPORTS
// ===================

export const feeReportApi = {
  async getCollectionSummary(filters?: FeeReportFilters): Promise<FeeCollectionSummaryReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/fees/collection_summary/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getPendingFees(filters?: FeeReportFilters): Promise<PendingFeesReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/fees/pending/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getPaymentHistory(filters?: FeeReportFilters): Promise<PaymentHistoryReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/fees/payment_history/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getDefaultersList(filters?: FeeReportFilters): Promise<DefaultersListReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/fees/defaulters/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },
}

// ===================
// ACADEMIC REPORTS
// ===================

export const academicReportApi = {
  async getExamResults(examId: string, filters?: AcademicReportFilters): Promise<ExamResultsReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/academics/exam_results/${examId}/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getStudentProgress(studentId: string, filters?: AcademicReportFilters): Promise<StudentProgressReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/academics/student_progress/${studentId}/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getSubjectAnalysis(subjectId: string, filters?: AcademicReportFilters): Promise<SubjectAnalysisReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/academics/subject_analysis/${subjectId}/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getGradeDistribution(filters?: AcademicReportFilters): Promise<GradeDistributionReport> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/academics/grade_distribution/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },
}

// ===================
// DASHBOARD
// ===================

export const dashboardApi = {
  async getAdminDashboard(academicYearId?: string): Promise<AdminDashboard> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/dashboard/admin/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getTeacherDashboard(teacherId?: string): Promise<TeacherDashboard> {
    const queryString = teacherId ? `?teacher_id=${teacherId}` : ''
    const response = await axios.get(
      `${BASE_URL}/dashboard/teacher/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async getQuickStats(): Promise<QuickStats> {
    const response = await axios.get(
      `${BASE_URL}/dashboard/quick_stats/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  },
}

// ===================
// EXPORT
// ===================

export const exportApi = {
  async exportReport(request: ExportRequest): Promise<ExportResponse> {
    const response = await axios.post(
      `${BASE_URL}/export/`,
      request,
      { headers: getAuthHeaders() }
    )
    return response.data
  },

  async downloadReport(fileUrl: string): Promise<Blob> {
    const response = await axios.get(fileUrl, {
      headers: getAuthHeaders(),
      responseType: 'blob',
    })
    return response.data
  },
}

// ===================
// COMBINED API EXPORT
// ===================

export const reportsApi = {
  student: studentReportApi,
  attendance: attendanceReportApi,
  fee: feeReportApi,
  academic: academicReportApi,
  dashboard: dashboardApi,
  export: exportApi,
}

export default reportsApi
