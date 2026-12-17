import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { studentLeaveApi, type ApplyLeaveInput, type LeaveFilters } from '@/services/api/studentLeaveApi'

// Leave reasons can be medical: drop from memory quickly.
const GC_MS = 60_000
const key = (...parts: unknown[]) => ['student-leave', ...parts] as const

export function useLeaveRequests(filters: LeaveFilters = {}, enabled = true) {
  return useQuery({
    enabled,
    queryKey: key('list', filters),
    queryFn: () => studentLeaveApi.list(filters),
    gcTime: GC_MS,
    retry: false,
  })
}

export function usePendingLeaveCount(enabled = true) {
  return useQuery({
    queryKey: key('pending-count'),
    queryFn: () => studentLeaveApi.pendingCount(),
    enabled,
    gcTime: GC_MS,
    staleTime: 30_000,
    refetchInterval: 120_000,
    retry: false,
  })
}

export function useChildrenLeaveSummary() {
  return useQuery({
    queryKey: key('children-summary'),
    queryFn: () => studentLeaveApi.childrenSummary(),
    gcTime: GC_MS,
    retry: false,
  })
}

function useRefresh() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['student-leave'] })
}

export function useApplyLeave() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (input: ApplyLeaveInput) => studentLeaveApi.apply(input), onSuccess: refresh })
}
export function useCancelLeave() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (id: string) => studentLeaveApi.cancel(id), onSuccess: refresh })
}
export function useDecideLeave() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: 'approve' | 'reject'; note?: string }) =>
      decision === 'approve' ? studentLeaveApi.approve(id, note) : studentLeaveApi.reject(id, note),
    onSuccess: refresh,
  })
}
