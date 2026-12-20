/**
 * useStaffLeave - Custom hooks for staff leave request management
 */

import { intlLocale } from '@/lib/locale'
import { useState, useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage, leaveBalanceApi, leaveRequestApi, leaveTypeApi } from '../services/api/hrApi'
import type {
  LeaveBalanceSummary,
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestStatus,
  LeaveType,
  LeaveDurationType,
} from '../types/hr.types'

export interface LeaveRequestFormData {
  leave_type: string
  start_date: string
  end_date: string
  start_duration_type: LeaveDurationType
  end_duration_type: LeaveDurationType
  reason: string
  contact_during_leave: string
  document: File | null
}

export const getDefaultLeaveRequestForm = (): LeaveRequestFormData => ({
  leave_type: '',
  start_date: '',
  end_date: '',
  start_duration_type: 'full_day',
  end_duration_type: 'full_day',
  reason: '',
  contact_during_leave: '',
  document: null,
})

export function useStaffLeave(initialYear = new Date().getFullYear()) {
  const [balanceSummary, setBalanceSummary] = useState<LeaveBalanceSummary | null>(null)
  const [myRequests, setMyRequests] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [yearFilter, setYearFilter] = useState(initialYear)
  const [statusFilter, setStatusFilter] = useState<LeaveRequestStatus | ''>('')

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [summaryData, requestsData, typesData] = await Promise.all([
        leaveBalanceApi.getMySummary(yearFilter),
        leaveRequestApi.getMyRequests({ year: yearFilter, status: statusFilter || undefined }),
        leaveTypeApi.getAll({ is_active: true }),
      ])
      // Handle both array and paginated response formats
      const requestsArray = Array.isArray(requestsData) ? requestsData : (requestsData as unknown as { results: LeaveRequest[] }).results || []
      const typesArray = Array.isArray(typesData) ? typesData : (typesData as unknown as { results: LeaveType[] }).results || []
      setBalanceSummary(summaryData)
      setMyRequests(requestsArray)
      setLeaveTypes(typesArray)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load leave data')
    } finally {
      setIsLoading(false)
    }
  }, [yearFilter, statusFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const createRequest = async (data: LeaveRequestFormData, submitImmediately = false) => {
    let request: LeaveRequest
    try {
      request = await leaveRequestApi.create({
      leave_type: data.leave_type,
      start_date: data.start_date,
      end_date: data.end_date,
      start_duration_type: data.start_duration_type,
      end_duration_type: data.end_duration_type,
      reason: data.reason,
      contact_during_leave: data.contact_during_leave,
      document: data.document || undefined,
      })
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to create leave request'))
      throw error
    }

    if (submitImmediately) {
      try {
        await leaveRequestApi.submit(request.id)
        toast.success('Leave request submitted for approval')
      } catch (error) {
        toast.error(`Saved as draft, but could not submit: ${getApiErrorMessage(error, 'submit failed')}`)
        await fetchData()
        throw error
      }
    } else {
      toast.success('Leave request saved as draft')
    }

    await fetchData()
    return request
  }

  const submitDraft = async (requestId: string) => {
    await leaveRequestApi.submit(requestId)
    toast.success('Leave request submitted for approval')
    await fetchData()
  }

  const cancelRequest = async (requestId: string) => {
    await leaveRequestApi.cancel(requestId)
    toast.success('Leave request cancelled')
    await fetchData()
  }

  const deleteDraft = async (requestId: string) => {
    await leaveRequestApi.delete(requestId)
    toast.success('Draft deleted')
    await fetchData()
  }

  const getRequestDetail = async (requestId: string): Promise<LeaveRequestDetail> => {
    return await leaveRequestApi.getById(requestId)
  }

  const getLeaveTypeInfo = (typeId: string) => {
    return leaveTypes.find(t => t.id === typeId)
  }

  return {
    balanceSummary,
    myRequests,
    leaveTypes,
    isLoading,
    yearFilter,
    setYearFilter,
    statusFilter,
    setStatusFilter,
    refresh: fetchData,
    createRequest,
    submitDraft,
    cancelRequest,
    deleteDraft,
    getRequestDetail,
    getLeaveTypeInfo,
  }
}

// Calculate estimated days from form data
export function calculateLeaveDays(
  startDate: string,
  endDate: string,
  startDurationType: LeaveDurationType,
  endDurationType: LeaveDurationType
): number {
  if (!startDate || !endDate) return 0
  const start = new Date(startDate)
  const end = new Date(endDate)
  if (end < start) return 0

  // Mirrors backend LeaveRequest.calculate_total_days
  if (startDate === endDate) {
    return startDurationType === 'full_day' ? 1 : 0.5
  }

  let days = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
  if (startDurationType === 'second_half') days -= 0.5
  if (endDurationType === 'first_half') days -= 0.5

  return days
}

// Format date for display
export function formatLeaveDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Status configuration
export const LEAVE_STATUS_CONFIG: Record<LeaveRequestStatus, {
  label: string
  variant: 'success' | 'warning' | 'error' | 'info' | 'default'
}> = {
  draft: { label: 'Draft', variant: 'default' },
  pending: { label: 'Pending Approval', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'error' },
  cancelled: { label: 'Cancelled', variant: 'default' },
  partially_approved: { label: 'Partially Approved', variant: 'info' },
}

export const DURATION_TYPE_OPTIONS = [
  { value: 'full_day', label: 'Full Day' },
  { value: 'first_half', label: 'First Half' },
  { value: 'second_half', label: 'Second Half' },
]
