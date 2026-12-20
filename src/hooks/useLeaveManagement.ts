/**
 * useLeaveManagement - Custom hooks for leave type and policy management
 * Extracts data fetching and CRUD operations from components
 */

import { schoolTodayIso } from '@/lib/locale'
import { useState, useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { leaveTypeApi, leavePolicyApi, designationApi } from '../services/api/hrApi'
import type {
  LeaveType,
  LeaveTypeCreatePayload,
  LeavePolicy,
  LeavePolicyCreatePayload,
  Designation,
} from '../types/hr.types'

// Leave Types Hook
export function useLeaveTypes(initialSearch = '') {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(initialSearch)

  const fetchLeaveTypes = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = search ? { search } : undefined
      const data = await leaveTypeApi.getAll(params)
      // Handle both array and paginated response formats
      const typesArray = Array.isArray(data) ? data : (data as unknown as { results: LeaveType[] }).results || []
      setLeaveTypes(typesArray)
    } catch (err) {
      console.error('Failed to fetch leave types:', err)
      setError('Failed to load leave types')
    } finally {
      setIsLoading(false)
    }
  }, [search])

  useEffect(() => {
    fetchLeaveTypes()
  }, [fetchLeaveTypes])

  const createLeaveType = async (data: LeaveTypeCreatePayload) => {
    await leaveTypeApi.create(data)
    toast.success('Leave type created successfully')
    await fetchLeaveTypes()
  }

  const updateLeaveType = async (id: string, data: LeaveTypeCreatePayload) => {
    await leaveTypeApi.update(id, data)
    toast.success('Leave type updated successfully')
    await fetchLeaveTypes()
  }

  const deleteLeaveType = async (id: string) => {
    await leaveTypeApi.delete(id)
    toast.success('Leave type deleted successfully')
    await fetchLeaveTypes()
  }

  return {
    leaveTypes,
    isLoading,
    error,
    search,
    setSearch,
    refresh: fetchLeaveTypes,
    createLeaveType,
    updateLeaveType,
    deleteLeaveType,
  }
}

// Leave Policies Hook
export function useLeavePolicies(initialSearch = '') {
  const [policies, setPolicies] = useState<LeavePolicy[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(initialSearch)

  const fetchPolicies = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = search ? { search } : undefined
      const data = await leavePolicyApi.getAll(params)
      // Handle both array and paginated response formats
      const policiesArray = Array.isArray(data) ? data : (data as unknown as { results: LeavePolicy[] }).results || []
      setPolicies(policiesArray)
    } catch (err) {
      console.error('Failed to fetch policies:', err)
      setError('Failed to load leave policies')
    } finally {
      setIsLoading(false)
    }
  }, [search])

  useEffect(() => {
    fetchPolicies()
  }, [fetchPolicies])

  const createPolicy = async (data: LeavePolicyCreatePayload) => {
    await leavePolicyApi.create(data)
    toast.success('Policy created successfully')
    await fetchPolicies()
  }

  const updatePolicy = async (id: string, data: LeavePolicyCreatePayload) => {
    await leavePolicyApi.update(id, data)
    toast.success('Policy updated successfully')
    await fetchPolicies()
  }

  const deletePolicy = async (id: string) => {
    await leavePolicyApi.delete(id)
    toast.success('Policy deleted successfully')
    await fetchPolicies()
  }

  return {
    policies,
    isLoading,
    error,
    search,
    setSearch,
    refresh: fetchPolicies,
    createPolicy,
    updatePolicy,
    deletePolicy,
  }
}

// Designations Hook
export function useDesignations() {
  const [designations, setDesignations] = useState<Designation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchDesignations = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await designationApi.getAll()
      // Handle both array and paginated response formats
      const desgArray = Array.isArray(data) ? data : (data as unknown as { results: Designation[] }).results || []
      setDesignations(desgArray)
    } catch (err) {
      console.error('Failed to fetch designations:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDesignations()
  }, [fetchDesignations])

  return {
    designations,
    isLoading,
    refresh: fetchDesignations,
  }
}

// Leave Type Form Default Values
export const getDefaultLeaveTypeForm = (existingCount = 0): LeaveTypeCreatePayload => ({
  name: '',
  code: '',
  description: '',
  is_paid: true,
  requires_document: false,
  min_days_notice: 1,
  max_consecutive_days: null,
  applicable_gender: 'all',
  color: '#3B82F6',
  is_applyable: true, // Staff can apply by default
  display_order: existingCount + 1,
  is_active: true,
})

// Leave Policy Form Default Values
export const getDefaultPolicyForm = (leaveTypeId = ''): LeavePolicyCreatePayload => ({
  name: '',
  leave_type: leaveTypeId,
  applicable_to_all: true,
  applicable_designations: [],
  annual_quota: 12,
  proration_method: 'monthly',
  accrual_type: 'yearly',
  carryforward_type: 'partial',
  max_carryforward_days: 5,
  carryforward_expiry_months: 3,
  allow_encashment: false,
  min_balance_for_encashment: null,
  max_encashment_days: null,
  effective_from: schoolTodayIso(),
  effective_to: null,
  is_active: true,
})

// Populate form from existing leave type
export const leaveTypeToForm = (type: LeaveType): LeaveTypeCreatePayload => ({
  name: type.name,
  code: type.code,
  description: type.description,
  is_paid: type.is_paid,
  requires_document: type.requires_document,
  min_days_notice: type.min_days_notice,
  max_consecutive_days: type.max_consecutive_days,
  applicable_gender: type.applicable_gender,
  color: type.color,
  is_applyable: type.is_applyable,
  display_order: type.display_order,
  is_active: type.is_active,
})

// Populate form from existing policy
export const policyToForm = (policy: LeavePolicy): LeavePolicyCreatePayload => ({
  name: policy.name,
  leave_type: policy.leave_type,
  applicable_to_all: policy.applicable_to_all,
  applicable_designations: policy.applicable_designations,
  annual_quota: policy.annual_quota,
  proration_method: policy.proration_method,
  accrual_type: policy.accrual_type,
  carryforward_type: policy.carryforward_type,
  max_carryforward_days: policy.max_carryforward_days,
  carryforward_expiry_months: policy.carryforward_expiry_months,
  allow_encashment: policy.allow_encashment,
  min_balance_for_encashment: policy.min_balance_for_encashment,
  max_encashment_days: policy.max_encashment_days,
  effective_from: policy.effective_from,
  effective_to: policy.effective_to,
  is_active: policy.is_active,
})
