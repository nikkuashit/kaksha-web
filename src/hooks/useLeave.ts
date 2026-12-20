/**
 * useLeave - TanStack Query hooks for leave management
 *
 * Provides hooks for:
 * - Fetching leave types, balances, and requests
 * - Creating and managing leave requests
 * - Approving/rejecting leave requests (for managers)
 */

import { intlLocale } from '@/lib/locale'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  LeaveType,
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestCreatePayload,
  LeaveApprovalActionPayload,
} from '@/types/hr.types'
import * as leaveService from '@/services/api/leaveService'

// =============================================================================
// QUERY KEYS
// =============================================================================

export const leaveKeys = {
  all: ['leave'] as const,
  types: () => [...leaveKeys.all, 'types'] as const,
  type: (id: string) => [...leaveKeys.types(), id] as const,
  balances: () => [...leaveKeys.all, 'balances'] as const,
  myBalances: (year?: number) => [...leaveKeys.balances(), 'my', year] as const,
  myBalanceSummary: (year?: number) => [...leaveKeys.balances(), 'my-summary', year] as const,
  employeeBalances: (employeeId?: string, year?: number) =>
    [...leaveKeys.balances(), 'employee', employeeId, year] as const,
  requests: () => [...leaveKeys.all, 'requests'] as const,
  myRequests: (filters?: { status?: string; year?: number }) =>
    [...leaveKeys.requests(), 'my', filters] as const,
  request: (id: string) => [...leaveKeys.requests(), id] as const,
  pendingApprovals: () => [...leaveKeys.requests(), 'pending-approvals'] as const,
  teamCalendar: (dates?: { start_date?: string; end_date?: string }) =>
    [...leaveKeys.all, 'team-calendar', dates] as const,
  calendar: (filters?: {
    start_date?: string
    end_date?: string
    department?: string
    employee?: string
    leave_type?: string
  }) => [...leaveKeys.all, 'calendar', filters] as const,
}

// =============================================================================
// LEAVE TYPES HOOKS
// =============================================================================

export function useLeaveTypes(params?: { is_active?: boolean; is_applyable?: boolean }) {
  return useQuery({
    queryKey: [...leaveKeys.types(), params],
    queryFn: () => leaveService.getLeaveTypes(params),
  })
}

export function useLeaveType(id: string, enabled = true) {
  return useQuery({
    queryKey: leaveKeys.type(id),
    queryFn: () => leaveService.getLeaveTypeById(id),
    enabled: enabled && !!id,
  })
}

// =============================================================================
// LEAVE BALANCES HOOKS
// =============================================================================

export function useMyLeaveBalances(year?: number) {
  return useQuery({
    queryKey: leaveKeys.myBalances(year),
    queryFn: () => leaveService.getMyLeaveBalances(year),
  })
}

export function useMyLeaveBalanceSummary(year?: number) {
  return useQuery({
    queryKey: leaveKeys.myBalanceSummary(year),
    queryFn: () => leaveService.getMyLeaveBalanceSummary(year),
  })
}

export function useEmployeeLeaveBalances(employeeId?: string, year?: number) {
  return useQuery({
    queryKey: leaveKeys.employeeBalances(employeeId, year),
    queryFn: () =>
      leaveService.getEmployeeLeaveBalances({ employee: employeeId, year }),
    enabled: !!employeeId,
  })
}

// =============================================================================
// LEAVE REQUESTS HOOKS
// =============================================================================

export function useMyLeaveRequests(filters?: { status?: string; year?: number }) {
  return useQuery({
    queryKey: leaveKeys.myRequests(filters),
    queryFn: () => leaveService.getMyLeaveRequests(filters),
  })
}

export function useLeaveRequest(id: string, enabled = true) {
  return useQuery({
    queryKey: leaveKeys.request(id),
    queryFn: () => leaveService.getLeaveRequestById(id),
    enabled: enabled && !!id,
  })
}

export function usePendingApprovals() {
  return useQuery({
    queryKey: leaveKeys.pendingApprovals(),
    queryFn: () => leaveService.getPendingApprovals(),
  })
}

// =============================================================================
// CALENDAR HOOKS
// =============================================================================

export function useTeamLeaveCalendar(dates?: { start_date?: string; end_date?: string }) {
  return useQuery({
    queryKey: leaveKeys.teamCalendar(dates),
    queryFn: () => leaveService.getTeamLeaveCalendar(dates),
  })
}

export function useLeaveCalendar(filters?: {
  start_date?: string
  end_date?: string
  department?: string
  employee?: string
  leave_type?: string
}) {
  return useQuery({
    queryKey: leaveKeys.calendar(filters),
    queryFn: () => leaveService.getAllLeaveCalendar(filters),
  })
}

// =============================================================================
// MUTATION HOOKS
// =============================================================================

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: LeaveRequestCreatePayload) =>
      leaveService.createLeaveRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.requests() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.balances() })
      toast.success('Leave request created successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create leave request')
    },
  })
}

export function useSubmitLeaveRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => leaveService.submitLeaveRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.requests() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.pendingApprovals() })
      toast.success('Leave request submitted for approval')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to submit leave request')
    },
  })
}

export function useCancelLeaveRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => leaveService.cancelLeaveRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.requests() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.balances() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.calendar() })
      toast.success('Leave request cancelled')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to cancel leave request')
    },
  })
}

export function useDeleteLeaveRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => leaveService.deleteLeaveRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.requests() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.balances() })
      toast.success('Draft deleted')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete draft')
    },
  })
}

export function useProcessLeaveApproval() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: LeaveApprovalActionPayload }) =>
      leaveService.processLeaveApproval(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: leaveKeys.requests() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.pendingApprovals() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.balances() })
      queryClient.invalidateQueries({ queryKey: leaveKeys.calendar() })

      const action = variables.data.action
      toast.success(
        action === 'approve' ? 'Leave request approved' : 'Leave request rejected'
      )
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to process leave request')
    },
  })
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

export function calculateLeaveDays(
  startDate: string,
  endDate: string,
  startDurationType: 'full_day' | 'first_half' | 'second_half' = 'full_day',
  endDurationType: 'full_day' | 'first_half' | 'second_half' = 'full_day'
): number {
  if (!startDate || !endDate) return 0

  const start = new Date(startDate)
  const end = new Date(endDate)

  if (end < start) return 0

  let days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1

  // Adjust for half days
  if (startDurationType !== 'full_day') days -= 0.5
  if (endDurationType !== 'full_day' && startDate !== endDate) days -= 0.5

  return days
}

export function formatLeaveDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
