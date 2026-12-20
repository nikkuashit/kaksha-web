/**
 * Attendance API Service
 * Handles all attendance-related API calls
 */

import { schoolTodayIso } from '@/lib/locale'
import axios from 'axios'
import type {
  AttendanceSession,
  AttendanceSettings,
  AttendanceRecord,
  BulkAttendancePayload,
  BulkAttendanceResponse,
  ClassAttendanceResponse,
  AttendanceDailyAnalytics,
  AttendanceWeeklyAnalytics,
  AttendanceMonthlyAnalytics,
  ClassWiseAnalytics,
  StudentAttendanceReport,
  LowAttendanceAnalytics,
  AttendanceFilters,
} from '../../types/attendance.types'
import type { PaginatedResponse } from './academicsApi'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class AttendanceService {
  // ===================
  // ATTENDANCE SESSIONS
  // ===================
  async getSessions(params?: { is_active?: boolean }): Promise<PaginatedResponse<AttendanceSession>> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance-sessions/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getSession(id: string): Promise<AttendanceSession> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance-sessions/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createSession(data: Partial<AttendanceSession>): Promise<AttendanceSession> {
    const response = await axios.post(`${API_BASE_URL}/academics/attendance-sessions/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateSession(id: string, data: Partial<AttendanceSession>): Promise<AttendanceSession> {
    const response = await axios.patch(`${API_BASE_URL}/academics/attendance-sessions/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteSession(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/attendance-sessions/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // ATTENDANCE SETTINGS
  // ===================
  async getSettings(): Promise<AttendanceSettings> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance-settings/`, {
      headers: getAuthHeaders(),
    })
    // Return first settings object
    const data = response.data as PaginatedResponse<AttendanceSettings>
    return data.results[0]
  }

  async updateSettings(id: string, data: Partial<AttendanceSettings>): Promise<AttendanceSettings> {
    const response = await axios.patch(`${API_BASE_URL}/academics/attendance-settings/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  // ===================
  // ATTENDANCE RECORDS
  // ===================
  async getAttendance(params?: AttendanceFilters): Promise<PaginatedResponse<AttendanceRecord>> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getAttendanceById(id: string): Promise<AttendanceRecord> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createAttendance(data: Partial<AttendanceRecord>): Promise<AttendanceRecord> {
    const response = await axios.post(`${API_BASE_URL}/academics/attendance/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateAttendance(id: string, data: Partial<AttendanceRecord>): Promise<AttendanceRecord> {
    const response = await axios.patch(`${API_BASE_URL}/academics/attendance/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteAttendance(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/attendance/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // BULK OPERATIONS
  // ===================
  async bulkCreate(payload: BulkAttendancePayload): Promise<BulkAttendanceResponse> {
    const response = await axios.post(`${API_BASE_URL}/academics/attendance/bulk-create/`, payload, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async markAllPresent(params: {
    class_id: string
    date: string
    session_id?: string
  }): Promise<{ message: string; count: number }> {
    const response = await axios.post(`${API_BASE_URL}/academics/attendance/mark-all-present/`, params, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  // ===================
  // CLASS ATTENDANCE
  // ===================
  async getByClass(params: {
    class_id: string
    date: string
    session_id?: string
  }): Promise<ClassAttendanceResponse> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/by-class/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  // ===================
  // ANALYTICS
  // ===================
  async getDailyAnalytics(params?: {
    date?: string
    class_id?: string
  }): Promise<AttendanceDailyAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/daily/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getWeeklyAnalytics(params?: {
    date?: string
    class_id?: string
  }): Promise<AttendanceWeeklyAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/weekly/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getMonthlyAnalytics(params?: {
    month?: number
    year?: number
    class_id?: string
  }): Promise<AttendanceMonthlyAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/monthly/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getClassWiseAnalytics(params?: {
    date_from?: string
    date_to?: string
  }): Promise<ClassWiseAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/class-wise/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getStudentAnalytics(
    studentId: string,
    params?: {
      date_from?: string
      date_to?: string
    }
  ): Promise<StudentAttendanceReport> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/student/${studentId}/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getLowAttendance(params?: {
    class_id?: string
    threshold?: number
    date_from?: string
    date_to?: string
  }): Promise<LowAttendanceAnalytics> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/low-attendance/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  // ===================
  // EXPORT
  // ===================
  async exportCSV(params?: {
    class_id?: string
    date_from?: string
    date_to?: string
    student_id?: string
  }): Promise<Blob> {
    const response = await axios.get(`${API_BASE_URL}/academics/attendance/analytics/export/`, {
      headers: getAuthHeaders(),
      params: { ...params, format: 'csv' },
      responseType: 'blob',
    })
    return response.data
  }

  downloadCSV(blob: Blob, filename?: string): void {
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename ?? `attendance_export_${schoolTodayIso()}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }
}

export const attendanceService = new AttendanceService()
