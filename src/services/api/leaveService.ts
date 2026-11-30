/**
 * Leave Service - API service for leave management
 *
 * This service provides a clean interface for leave-related API calls,
 * designed to work with TanStack Query for data fetching and mutations.
 */

import axios from 'axios'
import type {
  LeaveType,
  LeaveBalance,
  LeaveBalanceSummary,
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestCreatePayload,
  LeaveApprovalActionPayload,
  PaginatedResponse,
} from '@/types/hr.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE_URL = `${API_BASE_URL}/hr`

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// LEAVE TYPES
// =============================================================================

export async function getLeaveTypes(params?: {
  is_active?: boolean
  is_applyable?: boolean
  search?: string
}): Promise<LeaveType[]> {
  const response = await axios.get<LeaveType[] | { results: LeaveType[] }>(
    `${BASE_URL}/leave-types/`,
    {
      params,
      headers: getAuthHeaders(),
    }
  )

  // Handle both paginated and non-paginated responses
  const data = response.data
  return Array.isArray(data) ? data : data.results
}

export async function getLeaveTypeById(id: string): Promise<LeaveType> {
  const response = await axios.get<LeaveType>(`${BASE_URL}/leave-types/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// LEAVE BALANCES
// =============================================================================

export async function getMyLeaveBalances(year?: number): Promise<LeaveBalance[]> {
  const response = await axios.get<LeaveBalance[]>(`${BASE_URL}/leave-balances/my_balances/`, {
    params: { year },
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getMyLeaveBalanceSummary(year?: number): Promise<LeaveBalanceSummary> {
  const response = await axios.get<LeaveBalanceSummary>(`${BASE_URL}/leave-balances/my_summary/`, {
    params: { year },
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getEmployeeLeaveBalances(params: {
  employee?: string
  year?: number
  leave_type?: string
}): Promise<LeaveBalance[]> {
  const response = await axios.get<LeaveBalance[]>(`${BASE_URL}/leave-balances/`, {
    params,
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// LEAVE REQUESTS
// =============================================================================

export async function getMyLeaveRequests(params?: {
  status?: string
  year?: number
}): Promise<LeaveRequest[]> {
  const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/my_requests/`, {
    params,
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getLeaveRequestById(id: string): Promise<LeaveRequestDetail> {
  const response = await axios.get<LeaveRequestDetail>(`${BASE_URL}/leave-requests/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createLeaveRequest(
  data: LeaveRequestCreatePayload
): Promise<LeaveRequest> {
  const formData = new FormData()
  formData.append('leave_type', data.leave_type)
  formData.append('start_date', data.start_date)
  formData.append('end_date', data.end_date)
  formData.append('reason', data.reason)

  if (data.start_duration_type) {
    formData.append('start_duration_type', data.start_duration_type)
  }
  if (data.end_duration_type) {
    formData.append('end_duration_type', data.end_duration_type)
  }
  if (data.contact_during_leave) {
    formData.append('contact_during_leave', data.contact_during_leave)
  }
  if (data.document) {
    formData.append('document', data.document)
  }

  const response = await axios.post<LeaveRequest>(`${BASE_URL}/leave-requests/`, formData, {
    headers: {
      ...getAuthHeaders(),
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

export async function submitLeaveRequest(id: string): Promise<LeaveRequestDetail> {
  const response = await axios.post<LeaveRequestDetail>(
    `${BASE_URL}/leave-requests/${id}/submit/`,
    {},
    {
      headers: getAuthHeaders(),
    }
  )
  return response.data
}

export async function cancelLeaveRequest(id: string): Promise<LeaveRequestDetail> {
  const response = await axios.post<LeaveRequestDetail>(
    `${BASE_URL}/leave-requests/${id}/cancel/`,
    {},
    {
      headers: getAuthHeaders(),
    }
  )
  return response.data
}

export async function deleteLeaveRequest(id: string): Promise<void> {
  await axios.delete(`${BASE_URL}/leave-requests/${id}/`, {
    headers: getAuthHeaders(),
  })
}

// =============================================================================
// LEAVE APPROVALS (Admin/Manager)
// =============================================================================

export async function getPendingApprovals(): Promise<LeaveRequest[]> {
  const response = await axios.get<LeaveRequest[]>(
    `${BASE_URL}/leave-requests/pending_approvals/`,
    {
      headers: getAuthHeaders(),
    }
  )
  return response.data
}

export async function processLeaveApproval(
  id: string,
  data: LeaveApprovalActionPayload
): Promise<LeaveRequestDetail> {
  const response = await axios.post<LeaveRequestDetail>(
    `${BASE_URL}/leave-requests/${id}/process/`,
    data,
    {
      headers: getAuthHeaders(),
    }
  )
  return response.data
}

// =============================================================================
// LEAVE CALENDAR
// =============================================================================

export async function getTeamLeaveCalendar(params?: {
  start_date?: string
  end_date?: string
}): Promise<LeaveRequest[]> {
  const response = await axios.get<LeaveRequest[]>(
    `${BASE_URL}/leave-requests/team_calendar/`,
    {
      params,
      headers: getAuthHeaders(),
    }
  )
  return response.data
}

export async function getAllLeaveCalendar(params?: {
  start_date?: string
  end_date?: string
  department?: string
  employee?: string
  leave_type?: string
}): Promise<LeaveRequest[]> {
  const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/calendar/`, {
    params,
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// SERVICE OBJECT (for backwards compatibility)
// =============================================================================

export const leaveService = {
  // Leave Types
  getLeaveTypes,
  getLeaveTypeById,

  // Leave Balances
  getMyLeaveBalances,
  getMyLeaveBalanceSummary,
  getEmployeeLeaveBalances,

  // Leave Requests
  getMyLeaveRequests,
  getLeaveRequestById,
  createLeaveRequest,
  submitLeaveRequest,
  cancelLeaveRequest,
  deleteLeaveRequest,

  // Approvals
  getPendingApprovals,
  processLeaveApproval,

  // Calendar
  getTeamLeaveCalendar,
  getAllLeaveCalendar,
}

export default leaveService
