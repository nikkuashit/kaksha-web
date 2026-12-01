/**
 * Parent Dashboard API Service
 *
 * Handles all API calls related to parent dashboard analytics.
 *
 * Requirements (FR49-FR52):
 * - FR49: Parents view child attendance trends
 * - FR50: Parents view academic performance
 * - FR51: Compare performance across subjects
 * - FR52: View fee payment status
 */

import axios from 'axios'
import type {
  MyChildrenResponse,
  ChildAttendanceResponse,
  ChildAcademicsResponse,
  ChildFeesResponse,
  ChildDashboardResponse,
  ChildDocumentsResponse,
  AttendanceParams,
  AcademicsParams,
  FeesParams,
} from '@/types/parentDashboard.types'
import type { BookIssue } from './libraryApi'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// MY CHILDREN
// =============================================================================

export async function getMyChildren(): Promise<MyChildrenResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/my_children/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// ATTENDANCE
// =============================================================================

export async function getChildAttendance(
  studentId: string,
  params?: AttendanceParams
): Promise<ChildAttendanceResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/attendance/${studentId}/`,
    { headers: getAuthHeaders(), params }
  )
  return response.data
}

// =============================================================================
// ACADEMICS
// =============================================================================

export async function getChildAcademics(
  studentId: string,
  params?: AcademicsParams
): Promise<ChildAcademicsResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/academics/${studentId}/`,
    { headers: getAuthHeaders(), params }
  )
  return response.data
}

// =============================================================================
// FEES
// =============================================================================

export async function getChildFees(
  studentId: string,
  params?: FeesParams
): Promise<ChildFeesResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/fees/${studentId}/`,
    { headers: getAuthHeaders(), params }
  )
  return response.data
}

// =============================================================================
// DASHBOARD OVERVIEW
// =============================================================================

export async function getChildDashboard(
  studentId: string
): Promise<ChildDashboardResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/dashboard/${studentId}/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// LIBRARY
// =============================================================================

export async function getChildLibraryIssues(
  studentId: string
): Promise<{ results: BookIssue[]; has_library_account: boolean }> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/library/${studentId}/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// PARENT DASHBOARD API OBJECT
// =============================================================================

export const parentDashboardApi = {
  getMyChildren,
  getChildAttendance,
  getChildAcademics,
  getChildFees,
  getChildDashboard,
  getChildLibraryIssues,
}

export default parentDashboardApi

// =============================================================================
// DOCUMENTS
// =============================================================================

export async function getChildDocuments(studentId: string): Promise<ChildDocumentsResponse> {
  const response = await axios.get(
    `${API_BASE_URL}/academics/parent-dashboard/documents/${studentId}/`,
    { headers: getAuthHeaders() }
  )
  return response.data
}
