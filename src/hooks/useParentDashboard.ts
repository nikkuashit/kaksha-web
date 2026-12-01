/**
 * Parent Dashboard Hooks
 *
 * Custom hooks for parent dashboard analytics.
 *
 * Requirements (FR49-FR52):
 * - FR49: Parents view child attendance trends
 * - FR50: Parents view academic performance
 * - FR51: Compare performance across subjects
 * - FR52: View fee payment status
 */

import { useQuery } from '@tanstack/react-query'
import {
  getMyChildren,
  getChildAttendance,
  getChildAcademics,
  getChildFees,
  getChildDashboard,
  getChildDocuments,
} from '@/services/api/parentDashboardApi'
import type { AttendanceParams, AcademicsParams, FeesParams } from '@/types/parentDashboard.types'

// =============================================================================
// QUERY KEYS
// =============================================================================

const QUERY_KEYS = {
  myChildren: ['parent-dashboard', 'children'],
  childAttendance: (studentId: string, params?: AttendanceParams) => [
    'parent-dashboard',
    'attendance',
    studentId,
    params,
  ],
  childAcademics: (studentId: string, params?: AcademicsParams) => [
    'parent-dashboard',
    'academics',
    studentId,
    params,
  ],
  childFees: (studentId: string, params?: FeesParams) => [
    'parent-dashboard',
    'fees',
    studentId,
    params,
  ],
  childDashboard: (studentId: string) => ['parent-dashboard', 'dashboard', studentId],
  childDocuments: (studentId: string) => ['parent-dashboard', 'documents', studentId],
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Hook to get list of parent's children
 */
export function useMyChildren() {
  return useQuery({
    queryKey: QUERY_KEYS.myChildren,
    queryFn: getMyChildren,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to get child's attendance summary
 */
export function useChildAttendance(studentId: string, params?: AttendanceParams) {
  return useQuery({
    queryKey: QUERY_KEYS.childAttendance(studentId, params),
    queryFn: () => getChildAttendance(studentId, params),
    enabled: !!studentId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

/**
 * Hook to get child's academic performance
 */
export function useChildAcademics(studentId: string, params?: AcademicsParams) {
  return useQuery({
    queryKey: QUERY_KEYS.childAcademics(studentId, params),
    queryFn: () => getChildAcademics(studentId, params),
    enabled: !!studentId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

/**
 * Hook to get child's fee payment summary
 */
export function useChildFees(studentId: string, params?: FeesParams) {
  return useQuery({
    queryKey: QUERY_KEYS.childFees(studentId, params),
    queryFn: () => getChildFees(studentId, params),
    enabled: !!studentId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to get child's comprehensive dashboard data
 */
export function useChildDashboard(studentId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.childDashboard(studentId),
    queryFn: () => getChildDashboard(studentId),
    enabled: !!studentId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

/**
 * Hook to list a child's downloadable documents (report cards, certificates, ID card, receipts)
 */
export function useChildDocuments(studentId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.childDocuments(studentId),
    queryFn: () => getChildDocuments(studentId),
    enabled: !!studentId,
    staleTime: 60 * 1000,
  })
}

/**
 * Combined hook for parent dashboard with all children data
 */
export function useParentDashboard() {
  const childrenQuery = useMyChildren()

  return {
    children: childrenQuery.data?.children ?? [],
    childrenCount: childrenQuery.data?.count ?? 0,
    isLoading: childrenQuery.isLoading,
    isError: childrenQuery.isError,
    error: childrenQuery.error,
    refetch: childrenQuery.refetch,
  }
}
