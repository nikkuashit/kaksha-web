/**
 * HR API Service
 *
 * API functions for HR management:
 * - Departments and Designations
 * - Employee Profiles with reporting structure
 * - Leave Types, Policies, and Balances
 * - Leave Requests with approval workflow
 * - Holidays
 */

import axios from 'axios'
import type {
  Department,
  DepartmentCreatePayload,
  Designation,
  DesignationCreatePayload,
  EmployeeProfile,
  EmployeeHierarchy,
  EmployeeMinimal,
  EmployeeCreatePayload,
  EmployeeUpdatePayload,
  OrgChartNode,
  LeaveType,
  LeaveTypeCreatePayload,
  LeavePolicy,
  LeavePolicyCreatePayload,
  LeaveBalance,
  LeaveBalanceSummary,
  LeaveBalanceAdjustmentPayload,
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestCreatePayload,
  LeaveApprovalActionPayload,
  LeaveBalanceAuditLog,
  Holiday,
  HolidayCreatePayload,
  StaffAttendance,
  StaffAttendanceCheckInPayload,
  StaffAttendanceCheckOutPayload,
  StaffAttendanceSummary,
  TodayAttendanceResponse,
} from '../../types/hr.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE_URL = `${API_BASE_URL}/hr`

// Helper to get auth headers
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/** DRF serializes Decimal fields as strings; coerce leave balance numbers. */
const BALANCE_NUMERIC_FIELDS = [
  'opening_balance', 'annual_quota', 'adjustment', 'used', 'pending',
  'encashed', 'lapsed', 'total_available', 'available_balance',
] as const

function normalizeBalance(b: LeaveBalance): LeaveBalance {
  const out = { ...b } as Record<string, unknown>
  for (const f of BALANCE_NUMERIC_FIELDS) {
    if (f in out && out[f] !== null && out[f] !== undefined) {out[f] = Number(out[f])}
  }
  return out as unknown as LeaveBalance
}

function normalizeBalanceList(data: unknown): LeaveBalance[] {
  const list = Array.isArray(data) ? data : ((data as { results?: LeaveBalance[] })?.results ?? [])
  return list.map(normalizeBalance)
}

/** Extract a human readable message from an axios/DRF error response. */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (typeof data === 'string' && data.length < 300) {return data}
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    if (typeof d.error === 'string') {return d.error}
    if (typeof d.detail === 'string') {return d.detail}
    const parts: string[] = []
    for (const [key, val] of Object.entries(d)) {
      const msg = Array.isArray(val) ? val.join(' ') : typeof val === 'string' ? val : ''
      if (msg) {parts.push(key === 'non_field_errors' ? msg : `${key.replace(/_/g, ' ')}: ${msg}`)}
    }
    if (parts.length) {return parts.join('; ')}
  }
  return (error as Error)?.message || fallback
}

// =============================================================================
// DEPARTMENT API
// =============================================================================

export const departmentApi = {
  getAll: async (params?: {
    is_active?: boolean
    type?: string
    search?: string
  }): Promise<Department[]> => {
    const response = await axios.get<Department[]>(`${BASE_URL}/departments/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getById: async (id: string): Promise<Department> => {
    const response = await axios.get<Department>(`${BASE_URL}/departments/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: DepartmentCreatePayload): Promise<Department> => {
    const response = await axios.post<Department>(`${BASE_URL}/departments/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: Partial<DepartmentCreatePayload>): Promise<Department> => {
    const response = await axios.patch<Department>(`${BASE_URL}/departments/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/departments/${id}/`, {
      headers: getAuthHeaders(),
    })
  },

  getEmployees: async (id: string): Promise<EmployeeMinimal[]> => {
    const response = await axios.get<EmployeeMinimal[]>(`${BASE_URL}/departments/${id}/employees/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },
}

// =============================================================================
// DESIGNATION API
// =============================================================================

export const designationApi = {
  getAll: async (params?: {
    category?: string
    can_approve_leave?: boolean
    search?: string
  }): Promise<Designation[]> => {
    const response = await axios.get<Designation[]>(`${BASE_URL}/designations/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getById: async (id: string): Promise<Designation> => {
    const response = await axios.get<Designation>(`${BASE_URL}/designations/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: DesignationCreatePayload): Promise<Designation> => {
    const response = await axios.post<Designation>(`${BASE_URL}/designations/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: Partial<DesignationCreatePayload>): Promise<Designation> => {
    const response = await axios.patch<Designation>(`${BASE_URL}/designations/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/designations/${id}/`, {
      headers: getAuthHeaders(),
    })
  },
}

// =============================================================================
// EMPLOYEE PROFILE API
// =============================================================================

const MAX_EMPLOYEE_PAGES = 50

export const employeeApi = {
  /**
   * All employees matching the filters. The API paginates (`{count, next, results}`),
   * so follow `next` and always hand back a plain array.
   */
  getAll: async (params?: {
    department?: string
    designation?: string
    status?: string
    reports_to?: string
    search?: string
  }): Promise<EmployeeProfile[]> => {
    const rows: EmployeeProfile[] = []
    for (let page = 1; page <= MAX_EMPLOYEE_PAGES; page++) {
      const response = await axios.get<
        EmployeeProfile[] | { results?: EmployeeProfile[]; next?: string | null }
      >(`${BASE_URL}/employees/`, {
        params: { ...params, page },
        headers: getAuthHeaders(),
      })
      const data = response.data
      if (Array.isArray(data)) {
        return data
      }
      rows.push(...(data?.results ?? []))
      if (!data?.next) {
        break
      }
    }
    return rows
  },

  getById: async (id: string): Promise<EmployeeProfile> => {
    const response = await axios.get<EmployeeProfile>(`${BASE_URL}/employees/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getMyProfile: async (): Promise<EmployeeProfile> => {
    const response = await axios.get<EmployeeProfile>(`${BASE_URL}/employees/my_profile/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getMySubordinates: async (includeIndirect?: boolean): Promise<EmployeeMinimal[]> => {
    const response = await axios.get<EmployeeMinimal[]>(`${BASE_URL}/employees/my_subordinates/`, {
      params: { include_indirect: includeIndirect },
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getHierarchy: async (id: string): Promise<EmployeeHierarchy> => {
    const response = await axios.get<EmployeeHierarchy>(`${BASE_URL}/employees/${id}/hierarchy/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getOrgChart: async (): Promise<OrgChartNode[]> => {
    const response = await axios.get<OrgChartNode[]>(`${BASE_URL}/employees/org_chart/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: EmployeeCreatePayload): Promise<EmployeeProfile> => {
    const response = await axios.post<EmployeeProfile>(`${BASE_URL}/employees/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: EmployeeUpdatePayload): Promise<EmployeeProfile> => {
    const response = await axios.patch<EmployeeProfile>(`${BASE_URL}/employees/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/employees/${id}/`, {
      headers: getAuthHeaders(),
    })
  },
}

// =============================================================================
// LEAVE TYPE API
// =============================================================================

export const leaveTypeApi = {
  getAll: async (params?: {
    is_active?: boolean
    search?: string
  }): Promise<LeaveType[]> => {
    const response = await axios.get<{ results: LeaveType[] } | LeaveType[]>(`${BASE_URL}/leave-types/`, {
      params,
      headers: getAuthHeaders(),
    })
    // Handle both paginated and non-paginated responses
    const data = response.data
    return Array.isArray(data) ? data : data.results
  },

  getById: async (id: string): Promise<LeaveType> => {
    const response = await axios.get<LeaveType>(`${BASE_URL}/leave-types/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: LeaveTypeCreatePayload): Promise<LeaveType> => {
    const response = await axios.post<LeaveType>(`${BASE_URL}/leave-types/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: Partial<LeaveTypeCreatePayload>): Promise<LeaveType> => {
    const response = await axios.patch<LeaveType>(`${BASE_URL}/leave-types/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/leave-types/${id}/`, {
      headers: getAuthHeaders(),
    })
  },
}

// =============================================================================
// LEAVE POLICY API
// =============================================================================

export const leavePolicyApi = {
  getAll: async (params?: {
    leave_type?: string
    current?: boolean
    search?: string
  }): Promise<LeavePolicy[]> => {
    const response = await axios.get<LeavePolicy[]>(`${BASE_URL}/leave-policies/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getById: async (id: string): Promise<LeavePolicy> => {
    const response = await axios.get<LeavePolicy>(`${BASE_URL}/leave-policies/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getMyPolicies: async (): Promise<LeavePolicy[]> => {
    const response = await axios.get<LeavePolicy[]>(`${BASE_URL}/leave-policies/my_policies/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: LeavePolicyCreatePayload): Promise<LeavePolicy> => {
    const response = await axios.post<LeavePolicy>(`${BASE_URL}/leave-policies/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: Partial<LeavePolicyCreatePayload>): Promise<LeavePolicy> => {
    const response = await axios.patch<LeavePolicy>(`${BASE_URL}/leave-policies/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/leave-policies/${id}/`, {
      headers: getAuthHeaders(),
    })
  },
}

// =============================================================================
// LEAVE BALANCE API
// =============================================================================

export const leaveBalanceApi = {
  getAll: async (params?: {
    employee?: string
    year?: number
    leave_type?: string
  }): Promise<LeaveBalance[]> => {
    const response = await axios.get<LeaveBalance[]>(`${BASE_URL}/leave-balances/`, {
      params,
      headers: getAuthHeaders(),
    })
    return normalizeBalanceList(response.data)
  },

  getById: async (id: string): Promise<LeaveBalance> => {
    const response = await axios.get<LeaveBalance>(`${BASE_URL}/leave-balances/${id}/`, {
      headers: getAuthHeaders(),
    })
    return normalizeBalance(response.data)
  },

  getMyBalances: async (year?: number): Promise<LeaveBalance[]> => {
    const response = await axios.get<LeaveBalance[]>(`${BASE_URL}/leave-balances/my_balances/`, {
      params: { year },
      headers: getAuthHeaders(),
    })
    return normalizeBalanceList(response.data)
  },

  getMySummary: async (year?: number): Promise<LeaveBalanceSummary> => {
    const response = await axios.get<LeaveBalanceSummary>(`${BASE_URL}/leave-balances/my_summary/`, {
      params: { year },
      headers: getAuthHeaders(),
    })
    const d = response.data
    return {
      ...d,
      balances: normalizeBalanceList(d.balances),
      total_available: Number(d.total_available),
      total_used: Number(d.total_used),
      total_pending: Number(d.total_pending),
    }
  },

  adjust: async (data: LeaveBalanceAdjustmentPayload): Promise<LeaveBalance> => {
    const response = await axios.post<LeaveBalance>(`${BASE_URL}/leave-balances/adjust/`, data, {
      headers: getAuthHeaders(),
    })
    return normalizeBalance(response.data)
  },

  initializeYear: async (year: number): Promise<{ message: string }> => {
    const response = await axios.post<{ message: string }>(`${BASE_URL}/leave-balances/initialize_year/`, { year }, {
      headers: getAuthHeaders(),
    })
    return response.data
  },
}

// =============================================================================
// LEAVE REQUEST API
// =============================================================================

export const leaveRequestApi = {
  getAll: async (params?: {
    status?: string
    employee?: string
    start_date?: string
    end_date?: string
  }): Promise<LeaveRequest[]> => {
    // The endpoint is paginated (20/page); follow `next` links to fetch everything.
    const all: LeaveRequest[] = []
    let url: string | null = `${BASE_URL}/leave-requests/`
    let nextParams: Record<string, unknown> | undefined = params
    let guard = 0
    while (url && guard++ < 100) {
      const res: { data: LeaveRequest[] | { results: LeaveRequest[]; next: string | null } } =
        await axios.get(url, { params: nextParams, headers: getAuthHeaders() })
      if (Array.isArray(res.data)) {return res.data}
      all.push(...res.data.results)
      url = res.data.next
      nextParams = undefined
    }
    return all
  },

  getById: async (id: string): Promise<LeaveRequestDetail> => {
    const response = await axios.get<LeaveRequestDetail>(`${BASE_URL}/leave-requests/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getMyRequests: async (params?: {
    status?: string
    year?: number
  }): Promise<LeaveRequest[]> => {
    const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/my_requests/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getPendingApprovals: async (): Promise<LeaveRequest[]> => {
    const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/pending_approvals/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getTeamCalendar: async (params?: {
    start_date?: string
    end_date?: string
  }): Promise<LeaveRequest[]> => {
    const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/team_calendar/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: LeaveRequestCreatePayload): Promise<LeaveRequest> => {
    const formData = new FormData()
    formData.append('leave_type', data.leave_type)
    formData.append('start_date', data.start_date)
    formData.append('end_date', data.end_date)
    formData.append('reason', data.reason)
    if (data.start_duration_type) {formData.append('start_duration_type', data.start_duration_type)}
    if (data.end_duration_type) {formData.append('end_duration_type', data.end_duration_type)}
    if (data.contact_during_leave) {formData.append('contact_during_leave', data.contact_during_leave)}
    if (data.document) {formData.append('document', data.document)}

    const response = await axios.post<LeaveRequest>(`${BASE_URL}/leave-requests/`, formData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  submit: async (id: string): Promise<LeaveRequestDetail> => {
    const response = await axios.post<LeaveRequestDetail>(`${BASE_URL}/leave-requests/${id}/submit/`, {}, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  process: async (id: string, data: LeaveApprovalActionPayload): Promise<LeaveRequestDetail> => {
    const response = await axios.post<LeaveRequestDetail>(`${BASE_URL}/leave-requests/${id}/process/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  cancel: async (id: string): Promise<LeaveRequestDetail> => {
    const response = await axios.post<LeaveRequestDetail>(`${BASE_URL}/leave-requests/${id}/cancel/`, {}, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/leave-requests/${id}/`, {
      headers: getAuthHeaders(),
    })
  },

  calendar: async (params?: {
    start_date?: string
    end_date?: string
    department?: string
    employee?: string
    leave_type?: string
  }): Promise<LeaveRequest[]> => {
    const response = await axios.get<LeaveRequest[]>(`${BASE_URL}/leave-requests/calendar/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  reports: async (params?: {
    year?: number
    department?: string
    employee?: string
    leave_type?: string
  }): Promise<unknown> => {
    const response = await axios.get(`${BASE_URL}/leave-requests/reports/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },
}

// =============================================================================
// LEAVE BALANCE AUDIT LOG API
// =============================================================================

export const auditLogApi = {
  getAll: async (params?: {
    employee?: string
    action?: string
  }): Promise<LeaveBalanceAuditLog[]> => {
    const response = await axios.get<LeaveBalanceAuditLog[]>(`${BASE_URL}/audit-logs/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getById: async (id: string): Promise<LeaveBalanceAuditLog> => {
    const response = await axios.get<LeaveBalanceAuditLog>(`${BASE_URL}/audit-logs/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },
}

// =============================================================================
// HOLIDAY API
// =============================================================================

export const holidayApi = {
  getAll: async (params?: {
    year?: number
    type?: string
    search?: string
  }): Promise<Holiday[]> => {
    const response = await axios.get<Holiday[]>(`${BASE_URL}/holidays/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getById: async (id: string): Promise<Holiday> => {
    const response = await axios.get<Holiday>(`${BASE_URL}/holidays/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getUpcoming: async (limit?: number): Promise<Holiday[]> => {
    const response = await axios.get<Holiday[]>(`${BASE_URL}/holidays/upcoming/`, {
      params: { limit },
      headers: getAuthHeaders(),
    })
    return response.data
  },

  getByYear: async (): Promise<Record<number, Holiday[]>> => {
    const response = await axios.get<Record<number, Holiday[]>>(`${BASE_URL}/holidays/by_year/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  create: async (data: HolidayCreatePayload): Promise<Holiday> => {
    const response = await axios.post<Holiday>(`${BASE_URL}/holidays/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  update: async (id: string, data: Partial<HolidayCreatePayload>): Promise<Holiday> => {
    const response = await axios.patch<Holiday>(`${BASE_URL}/holidays/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/holidays/${id}/`, {
      headers: getAuthHeaders(),
    })
  },
}

// =============================================================================
// STAFF ATTENDANCE API
// =============================================================================

export const staffAttendanceApi = {
  /**
   * Get all attendance records (admin sees all, staff sees own)
   */
  getAll: async (params?: {
    start_date?: string
    end_date?: string
    employee?: string
    status?: string
  }): Promise<StaffAttendance[]> => {
    const response = await axios.get<StaffAttendance[]>(`${BASE_URL}/staff-attendance/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Get current user's attendance records
   */
  getMyAttendance: async (params?: {
    start_date?: string
    end_date?: string
  }): Promise<StaffAttendance[]> => {
    const response = await axios.get<StaffAttendance[]>(`${BASE_URL}/staff-attendance/my_attendance/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Get today's attendance record for current user
   */
  getToday: async (): Promise<StaffAttendance | TodayAttendanceResponse> => {
    const response = await axios.get<StaffAttendance | TodayAttendanceResponse>(`${BASE_URL}/staff-attendance/today/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Check in with photo and geolocation
   */
  checkIn: async (data: StaffAttendanceCheckInPayload): Promise<StaffAttendance> => {
    const response = await axios.post<StaffAttendance>(`${BASE_URL}/staff-attendance/check_in/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Check out with photo and geolocation
   */
  checkOut: async (data: StaffAttendanceCheckOutPayload): Promise<StaffAttendance> => {
    const response = await axios.post<StaffAttendance>(`${BASE_URL}/staff-attendance/check_out/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Get attendance summary for current user
   */
  getSummary: async (params?: {
    start_date?: string
    end_date?: string
  }): Promise<StaffAttendanceSummary> => {
    const response = await axios.get<StaffAttendanceSummary>(`${BASE_URL}/staff-attendance/summary/`, {
      params,
      headers: getAuthHeaders(),
    })
    return response.data
  },

  /**
   * Get attendance record by ID
   */
  getById: async (id: string): Promise<StaffAttendance> => {
    const response = await axios.get<StaffAttendance>(`${BASE_URL}/staff-attendance/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  },
}

// =============================================================================
// COMBINED HR API EXPORT
// =============================================================================

export const hrApi = {
  departments: departmentApi,
  designations: designationApi,
  employees: employeeApi,
  leaveTypes: leaveTypeApi,
  leavePolicies: leavePolicyApi,
  leaveBalances: leaveBalanceApi,
  leaveRequests: leaveRequestApi,
  auditLogs: auditLogApi,
  holidays: holidayApi,
  staffAttendance: staffAttendanceApi,
}

export default hrApi
