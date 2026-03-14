/**
 * Workflow and Request Types
 */

// Request Type
export interface RequestType {
  id: string
  name: string
  slug: string
  description: string
  category: 'administrative' | 'academic' | 'financial' | 'transport' | 'communication'
  category_name?: string
  requires_clearance: boolean
  requires_payment: boolean
  payment_amount: number | null
  form_schema: FormSchema | null
  allowed_roles: string[]
  approval_workflow: string | null
  workflow_name: string | null
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface FormSchema {
  fields: FormField[]
}

export interface FormField {
  name: string
  type: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'checkbox' | 'file'
  label: string
  required: boolean
  options?: string[]
  default?: string | number | boolean
  placeholder?: string
  min?: number
  max?: number
}

// Approval Workflow
export interface ApprovalWorkflow {
  id: string
  name: string
  slug: string
  description: string
  is_sequential: boolean
  is_active: boolean
  steps: ApprovalStep[]
  step_count: number
  created_at: string
  updated_at: string
}

export interface ApprovalStep {
  id: string
  name: string
  description: string
  step_order: number
  approver_type: 'role' | 'user' | 'class_teacher' | 'department_head'
  approver_role: string | null
  department: string | null
  is_optional: boolean
  can_reject: boolean
  requires_comment: boolean
  auto_approve_after_days: number | null
  is_active: boolean
}

// Clearance Type
export interface ClearanceType {
  id: string
  name: string
  slug: string
  description: string
  department: string
  clearance_role: string
  clearance_order: number
  check_description: string
  is_active: boolean
}

// Request Status
export type RequestStatus =
  | 'draft'
  | 'submitted'
  | 'pending_clearance'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'completed'

export type RequestPriority = 'low' | 'normal' | 'high' | 'urgent'

export type PaymentStatus = 'not_required' | 'pending' | 'completed' | 'failed'

// Student minimal info for requests
export interface StudentMinimal {
  id: string
  first_name: string
  last_name: string
  admission_number: string
  current_class_name?: string | null
}

// My Children response for parent
export interface MyChildrenResponse {
  children: StudentMinimal[]
  parent_name: string
  count: number
  message?: string
}

// Request
export interface Request {
  id: string
  request_number: string
  title: string
  description: string
  form_data: Record<string, unknown>
  request_type: string
  request_type_name?: string
  request_type_data?: RequestType
  submitted_by: number
  submitted_by_name?: string
  submitted_by_data?: UserMinimal
  students: string[]
  student_names?: string | null
  students_data?: StudentMinimal[]
  status: RequestStatus
  status_display: string
  priority: RequestPriority
  priority_display: string
  current_step: string | null
  current_step_data?: ApprovalStep
  current_approval_step?: number | null
  current_clearance_step?: number | null
  is_bypassed: boolean
  bypassed_by: number | null
  bypassed_by_data?: UserMinimal
  bypassed_at: string | null
  bypass_reason: string
  payment_status: PaymentStatus
  payment_amount: number | null
  payment_transaction_id: string
  attachments_count: number
  admin_notes: string
  submitted_at: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  approvals?: RequestApproval[]
  clearances?: RequestClearance[]
  attachments?: RequestAttachment[]
  history?: RequestHistory[]
}

export interface UserMinimal {
  id: number
  username: string
  email: string
  full_name: string
}

// Request Approval
export interface RequestApproval {
  id: string
  approval_step: string
  step_name: string
  step_order: number
  status: 'pending' | 'approved' | 'rejected' | 'skipped' | 'bypassed'
  status_display: string
  approved_by: number | null
  approved_by_name: string | null
  approved_at: string | null
  approver_role: string | null
  approver_role_name: string | null
  is_final: boolean
  comments: string
  conditions?: Record<string, unknown>
  actioned_at: string | null
  due_date: string | null
  created_at: string
  updated_at: string
}

// Request Clearance
export interface RequestClearance {
  id: string
  clearance_type: string
  clearance_name: string
  department: string
  department_name: string
  order: number
  clearance_order: number
  status: 'pending' | 'in_progress' | 'cleared' | 'denied' | 'not_cleared' | 'bypassed'
  status_display: string
  cleared_by: number | null
  cleared_by_name: string | null
  cleared_at: string | null
  verification_notes: string
  remarks: string
  pending_dues: number | null
  pending_items: string[]
  actioned_at: string | null
  created_at: string
  updated_at: string
}

// Request Attachment
export interface RequestAttachment {
  id: string
  file: string
  file_url: string
  file_name: string
  file_type: string
  file_size: number
  uploaded_by: number
  uploaded_by_name: string | null
  description: string
  created_at: string
}

// Request History
export type RequestHistoryAction =
  | 'created'
  | 'submitted'
  | 'cancelled'
  | 'approval_given'
  | 'approval_rejected'
  | 'clearance_given'
  | 'clearance_denied'
  | 'bypassed'
  | 'completed'
  | 'comment_added'
  | 'attachment_added'
  | 'status_changed'

export interface RequestHistory {
  id: string
  action: RequestHistoryAction
  action_display: string
  performed_by: number | null
  performed_by_name: string | null
  role_name: string | null
  action_by: number | null
  action_by_name: string | null
  previous_status: string | null
  new_status: string | null
  details: Record<string, unknown>
  comments: string
  created_at: string
}

// API Payloads
export interface CreateRequestPayload {
  request_type: string
  title: string
  description?: string
  form_data?: Record<string, unknown>
  students?: string[]
  priority?: RequestPriority
}

export interface ApprovalActionPayload {
  action: 'approve' | 'reject' | 'skip'
  comments?: string
}

export interface ClearanceActionPayload {
  action: 'grant' | 'deny'
  comments?: string
  verification_notes?: string
  pending_dues?: number
  pending_items?: string
}

export interface BypassActionPayload {
  reason: string
}

// Stats
export interface RequestStats {
  total: number
  draft: number
  pending: number
  approved: number
  rejected: number
  completed: number
  pending_my_approval?: number
  pending_my_clearance?: number
}
