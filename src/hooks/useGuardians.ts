import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guardiansService, type GuardianFlags } from '@/services/api/guardiansApi'

export const guardianKeys = {
  list: (studentId: string, includeEnded: boolean) => ['guardians', studentId, includeEnded] as const,
  all: (studentId: string) => ['guardians', studentId] as const,
  pickup: (studentId: string) => ['pickup-summary', studentId] as const,
}

export function useGuardians(studentId: string, includeEnded = false) {
  return useQuery({
    queryKey: guardianKeys.list(studentId, includeEnded),
    queryFn: () => guardiansService.list(studentId, includeEnded),
    retry: false,
  })
}

export function usePickupSummary(studentId: string) {
  return useQuery({
    queryKey: guardianKeys.pickup(studentId),
    queryFn: () => guardiansService.pickupSummary(studentId),
    retry: false,
  })
}

/** Every guardian change refreshes the guardian list, the pickup summary and the alert strip. */
function useInvalidate(studentId: string) {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: guardianKeys.all(studentId) }),
      qc.invalidateQueries({ queryKey: guardianKeys.pickup(studentId) }),
      qc.invalidateQueries({ queryKey: ['student-alerts', studentId] }),
    ])
}

export function useUpdateGuardianFlags(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (v: { guardianId: string; flags: GuardianFlags }) =>
      guardiansService.updateFlags(studentId, v.guardianId, v.flags),
    onSuccess: done,
  })
}

export function useReorderGuardians(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (guardianIds: string[]) => guardiansService.reorder(studentId, guardianIds),
    onSuccess: done,
  })
}

export function useEndGuardian(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (v: { guardianId: string; endDate?: string }) =>
      guardiansService.end(studentId, v.guardianId, v.endDate),
    onSuccess: done,
  })
}

export function useRestoreGuardian(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (guardianId: string) => guardiansService.restore(studentId, guardianId),
    onSuccess: done,
  })
}

export function useSetRestriction(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (v: { guardianId: string; note: string; expiresOn?: string | null }) =>
      guardiansService.setRestriction(studentId, v.guardianId, v.note, v.expiresOn),
    onSuccess: done,
  })
}

export function useClearRestriction(studentId: string) {
  const done = useInvalidate(studentId)
  return useMutation({
    mutationFn: (guardianId: string) => guardiansService.clearRestriction(studentId, guardianId),
    onSuccess: done,
  })
}
