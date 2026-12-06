/** React Query hooks for staff homework management. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createHomework,
  deleteHomework,
  getHomeworkOptions,
  getRoster,
  gradeSubmission,
  listHomework,
  updateHomework,
  type GradeInput,
  type HomeworkFilters,
  type HomeworkInput,
} from '../services/api/homeworkApi'

const KEY = ['staff-homework'] as const

export function useHomeworkList(filters: HomeworkFilters) {
  return useQuery({ queryKey: [...KEY, 'list', filters], queryFn: () => listHomework(filters) })
}

export function useHomeworkOptions() {
  return useQuery({ queryKey: [...KEY, 'options'], queryFn: getHomeworkOptions, staleTime: 5 * 60 * 1000 })
}

export function useRoster(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'roster', id],
    queryFn: () => getRoster(id!),
    enabled: Boolean(id),
  })
}

export function useCreateHomework() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: HomeworkInput) => createHomework(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateHomework() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<HomeworkInput> }) => updateHomework(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteHomework() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteHomework(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useGradeSubmission(homeworkId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ submissionId, data }: { submissionId: string; data: GradeInput }) =>
      gradeSubmission(homeworkId, submissionId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
