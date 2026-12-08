import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { onboardingService } from '../services/api/onboardingApi'

export const ONBOARDING_KEYS = {
  datasets: ['onboarding', 'datasets'] as const,
  studentCount: ['onboarding', 'student-count'] as const,
  run: (id: string, params: object) => ['onboarding', 'run', id, params] as const,
}

export function useOnboardingDatasets() {
  return useQuery({ queryKey: ONBOARDING_KEYS.datasets, queryFn: () => onboardingService.listDatasets() })
}

export function useStudentCount(enabled = true) {
  return useQuery({
    queryKey: ONBOARDING_KEYS.studentCount,
    queryFn: () => onboardingService.studentCount(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useOnboardingUpload() {
  return useMutation({ mutationFn: (v: { file: File; dataset?: string }) => onboardingService.upload(v.file, v.dataset) })
}

export function useRunRows(id: string | null, params: { dataset?: string; status?: string; page?: number; page_size?: number }) {
  return useQuery({
    queryKey: ONBOARDING_KEYS.run(id ?? '', params),
    queryFn: () => onboardingService.getRun(id!, params),
    enabled: !!id,
  })
}

export function useInvalidateOnboarding() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['onboarding'] })
}
