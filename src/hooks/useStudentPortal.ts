import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { studentPortalApi, type AssignmentStatus, type SubmitPayload } from '@/services/api/studentPortalApi'

const MINUTE_MS = 60_000

export const STUDENT_PORTAL_KEYS = {
  home: ['studentPortal', 'home'] as const,
  grades: ['studentPortal', 'grades'] as const,
  assignments: ['studentPortal', 'assignments'] as const,
  achievements: ['studentPortal', 'achievements'] as const,
}

export function useStudentHome() {
  return useQuery({ queryKey: STUDENT_PORTAL_KEYS.home, queryFn: () => studentPortalApi.getHome(), staleTime: MINUTE_MS })
}

export function useStudentGrades(page = 1) {
  return useQuery({
    queryKey: [...STUDENT_PORTAL_KEYS.grades, page],
    queryFn: () => studentPortalApi.getGrades({ page }),
    staleTime: MINUTE_MS,
  })
}

export function useStudentAssignments(status?: AssignmentStatus) {
  return useQuery({
    queryKey: [...STUDENT_PORTAL_KEYS.assignments, status ?? 'all'],
    queryFn: () => studentPortalApi.getAssignments(status ? { status } : undefined),
    staleTime: 30_000,
  })
}

export function useSubmitAssignment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & SubmitPayload) => studentPortalApi.submitAssignment(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STUDENT_PORTAL_KEYS.assignments })
      queryClient.invalidateQueries({ queryKey: STUDENT_PORTAL_KEYS.home })
      queryClient.invalidateQueries({ queryKey: STUDENT_PORTAL_KEYS.achievements })
    },
  })
}

export function useStudentAchievements() {
  return useQuery({
    queryKey: STUDENT_PORTAL_KEYS.achievements,
    queryFn: () => studentPortalApi.getAchievements(),
    staleTime: MINUTE_MS,
  })
}
