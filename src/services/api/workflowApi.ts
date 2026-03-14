/**
 * Workflow API Service
 *
 * Handles all API calls related to request types, workflows, requests, approvals, and clearances.
 */

import axios from 'axios'
import type {
  RequestType,
  ApprovalWorkflow,
  ClearanceType,
  Request,
  RequestStats,
  CreateRequestPayload,
  ApprovalActionPayload,
  ClearanceActionPayload,
  BypassActionPayload,
  RequestAttachment,
  MyChildrenResponse,
} from '../../types/workflow.types'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// =============================================================================
// REQUEST TYPES
// =============================================================================

export async function getRequestTypes(params?: {
  category?: string
  search?: string
}): Promise<RequestType[]> {
  const response = await axios.get(`${API_BASE_URL}/workflows/request-types/`, {
    headers: getAuthHeaders(),
    params,
  })
  return response.data.results ?? response.data
}

export async function getRequestType(id: string): Promise<RequestType> {
  const response = await axios.get(`${API_BASE_URL}/workflows/request-types/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// APPROVAL WORKFLOWS
// =============================================================================

export async function getApprovalWorkflows(): Promise<ApprovalWorkflow[]> {
  const response = await axios.get(`${API_BASE_URL}/workflows/workflows/`, {
    headers: getAuthHeaders(),
  })
  return response.data.results ?? response.data
}

export async function getApprovalWorkflow(id: string): Promise<ApprovalWorkflow> {
  const response = await axios.get(`${API_BASE_URL}/workflows/workflows/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// CLEARANCE TYPES
// =============================================================================

export async function getClearanceTypes(): Promise<ClearanceType[]> {
  const response = await axios.get(`${API_BASE_URL}/workflows/clearance-types/`, {
    headers: getAuthHeaders(),
  })
  return response.data.results ?? response.data
}

// =============================================================================
// REQUESTS
// =============================================================================

export interface GetRequestsParams {
  status?: string
  request_type?: string
  priority?: string
  pending_my_approval?: boolean
  pending_my_clearance?: boolean
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export async function getRequests(params?: GetRequestsParams): Promise<PaginatedResponse<Request>> {
  const response = await axios.get(`${API_BASE_URL}/workflows/requests/`, {
    headers: getAuthHeaders(),
    params: {
      ...params,
      pending_my_approval: params?.pending_my_approval ? 'true' : undefined,
      pending_my_clearance: params?.pending_my_clearance ? 'true' : undefined,
    },
  })
  return response.data
}

export async function getRequest(id: string): Promise<Request> {
  const response = await axios.get(`${API_BASE_URL}/workflows/requests/${id}/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function createRequest(data: CreateRequestPayload): Promise<Request> {
  const response = await axios.post(`${API_BASE_URL}/workflows/requests/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function updateRequest(id: string, data: Partial<CreateRequestPayload>): Promise<Request> {
  const response = await axios.patch(`${API_BASE_URL}/workflows/requests/${id}/`, data, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function deleteRequest(id: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/workflows/requests/${id}/`, {
    headers: getAuthHeaders(),
  })
}

// =============================================================================
// REQUEST ACTIONS
// =============================================================================

export async function submitRequest(id: string): Promise<Request> {
  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${id}/submit/`,
    {},
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function approveRequest(id: string, data: ApprovalActionPayload): Promise<Request> {
  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${id}/approve/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function processClearance(id: string, data: ClearanceActionPayload): Promise<Request> {
  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${id}/clearance/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function bypassRequest(id: string, data: BypassActionPayload): Promise<Request> {
  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${id}/bypass/`,
    data,
    { headers: getAuthHeaders() }
  )
  return response.data
}

export async function cancelRequest(id: string, reason?: string): Promise<Request> {
  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${id}/cancel/`,
    { reason },
    { headers: getAuthHeaders() }
  )
  return response.data
}

// =============================================================================
// ATTACHMENTS
// =============================================================================

export async function addAttachment(
  requestId: string,
  file: File,
  description?: string
): Promise<RequestAttachment> {
  const formData = new FormData()
  formData.append('file', file)
  if (description) {
    formData.append('description', description)
  }

  const response = await axios.post(
    `${API_BASE_URL}/workflows/requests/${requestId}/add_attachment/`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

// =============================================================================
// USER-SPECIFIC ENDPOINTS
// =============================================================================

export async function getMyRequests(): Promise<Request[]> {
  const response = await axios.get(`${API_BASE_URL}/workflows/requests/my_requests/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getPendingActions(): Promise<Request[]> {
  const response = await axios.get(`${API_BASE_URL}/workflows/requests/pending_actions/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getRequestStats(): Promise<RequestStats> {
  const response = await axios.get(`${API_BASE_URL}/workflows/requests/stats/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

export async function getMyChildren(): Promise<MyChildrenResponse> {
  const response = await axios.get(`${API_BASE_URL}/academics/parents/my_children/`, {
    headers: getAuthHeaders(),
  })
  return response.data
}

// =============================================================================
// WORKFLOW API OBJECT
// =============================================================================

export const workflowApi = {
  // Request Types
  getRequestTypes,
  getRequestType,

  // Approval Workflows
  getApprovalWorkflows,
  getApprovalWorkflow,

  // Clearance Types
  getClearanceTypes,

  // Requests
  getRequests,
  getRequest,
  createRequest,
  updateRequest,
  deleteRequest,

  // Request Actions
  submitRequest,
  approveRequest,
  processClearance,
  bypassRequest,
  cancelRequest,

  // Attachments
  addAttachment,

  // User-specific
  getMyRequests,
  getPendingActions,
  getRequestStats,
  getMyChildren,
}

export default workflowApi
