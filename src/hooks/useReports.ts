/**
 * Reports & Analytics Hooks
 * React Query hooks for reports-related data fetching and mutations
 */

import { useQuery, useMutation } from '@tanstack/react-query'
import { reportsApi } from '@/services/api/reportsApi'
import type {
  StudentReportFilters,
  AttendanceReportFilters,
  FeeReportFilters,
  AcademicReportFilters,
  ExportRequest,
} from '@/types/reports.types'

// ===================
// STUDENT REPORTS
// ===================

export function useStudentListReport(filters?: StudentReportFilters) {
  return useQuery({
    queryKey: ['studentListReport', filters],
    queryFn: () => reportsApi.student.getStudentList(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useStudentProfileReport(studentId: string) {
  return useQuery({
    queryKey: ['studentProfileReport', studentId],
    queryFn: () => reportsApi.student.getStudentProfile(studentId),
    enabled: !!studentId,
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function useEnrollmentSummary(academicYearId?: string) {
  return useQuery({
    queryKey: ['enrollmentSummary', academicYearId],
    queryFn: () => reportsApi.student.getEnrollmentSummary(academicYearId),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

// ===================
// ATTENDANCE REPORTS
// ===================

export function useDailyAttendanceReport(date?: string) {
  return useQuery({
    queryKey: ['dailyAttendanceReport', date],
    queryFn: () => reportsApi.attendance.getDailyReport(date),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useMonthlyAttendanceSummary(params?: { month?: number; year?: number; academic_year?: string }) {
  return useQuery({
    queryKey: ['monthlyAttendanceSummary', params],
    queryFn: () => reportsApi.attendance.getMonthlySummary(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useStudentAttendanceReport(studentId: string, filters?: AttendanceReportFilters) {
  return useQuery({
    queryKey: ['studentAttendanceReport', studentId, filters],
    queryFn: () => reportsApi.attendance.getStudentAttendance(studentId, filters),
    enabled: !!studentId,
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function useLowAttendanceAlerts(filters?: AttendanceReportFilters) {
  return useQuery({
    queryKey: ['lowAttendanceAlerts', filters],
    queryFn: () => reportsApi.attendance.getLowAttendanceAlerts(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ===================
// FEE REPORTS
// ===================

export function useFeeCollectionSummary(filters?: FeeReportFilters) {
  return useQuery({
    queryKey: ['feeCollectionSummary', filters],
    queryFn: () => reportsApi.fee.getCollectionSummary(filters),
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function usePendingFeesReport(filters?: FeeReportFilters) {
  return useQuery({
    queryKey: ['pendingFeesReport', filters],
    queryFn: () => reportsApi.fee.getPendingFees(filters),
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function usePaymentHistoryReport(filters?: FeeReportFilters) {
  return useQuery({
    queryKey: ['paymentHistoryReport', filters],
    queryFn: () => reportsApi.fee.getPaymentHistory(filters),
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function useDefaultersList(filters?: FeeReportFilters) {
  return useQuery({
    queryKey: ['defaultersList', filters],
    queryFn: () => reportsApi.fee.getDefaultersList(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ===================
// ACADEMIC REPORTS
// ===================

export function useExamResultsReport(examId: string, filters?: AcademicReportFilters) {
  return useQuery({
    queryKey: ['examResultsReport', examId, filters],
    queryFn: () => reportsApi.academic.getExamResults(examId, filters),
    enabled: !!examId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useStudentProgressReport(studentId: string, filters?: AcademicReportFilters) {
  return useQuery({
    queryKey: ['studentProgressReport', studentId, filters],
    queryFn: () => reportsApi.academic.getStudentProgress(studentId, filters),
    enabled: !!studentId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useSubjectAnalysis(subjectId: string, filters?: AcademicReportFilters) {
  return useQuery({
    queryKey: ['subjectAnalysis', subjectId, filters],
    queryFn: () => reportsApi.academic.getSubjectAnalysis(subjectId, filters),
    enabled: !!subjectId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useGradeDistribution(filters?: AcademicReportFilters) {
  return useQuery({
    queryKey: ['gradeDistribution', filters],
    queryFn: () => reportsApi.academic.getGradeDistribution(filters),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

// ===================
// DASHBOARD
// ===================

export function useAdminDashboard(academicYearId?: string) {
  return useQuery({
    queryKey: ['adminDashboard', academicYearId],
    queryFn: () => reportsApi.dashboard.getAdminDashboard(academicYearId),
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
  })
}

export function useTeacherDashboard(teacherId?: string) {
  return useQuery({
    queryKey: ['teacherDashboard', teacherId],
    queryFn: () => reportsApi.dashboard.getTeacherDashboard(teacherId),
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
  })
}

export function useQuickStats() {
  return useQuery({
    queryKey: ['quickStats'],
    queryFn: () => reportsApi.dashboard.getQuickStats(),
    staleTime: 1 * 60 * 1000, // 1 minute
    refetchInterval: 3 * 60 * 1000, // Auto-refresh every 3 minutes
  })
}

// ===================
// EXPORT
// ===================

export function useExportReport() {
  return useMutation({
    mutationFn: (request: ExportRequest) => reportsApi.export.exportReport(request),
  })
}

export function useDownloadReport() {
  return useMutation({
    mutationFn: (fileUrl: string) => reportsApi.export.downloadReport(fileUrl),
  })
}
