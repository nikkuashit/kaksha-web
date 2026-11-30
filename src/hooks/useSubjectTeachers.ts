/**
 * Subject Teacher Assignment Hooks
 * React Query hooks for managing subject-teacher assignments per section
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { academicsService } from '../services/api/academicsApi'
import type { SubjectTeacherCreate, SubjectTeacherFilters } from '../services/api/academicsApi'

export function useSubjectTeachers(filters?: SubjectTeacherFilters) {
  return useQuery({
    queryKey: ['subject-teachers', filters],
    queryFn: () => academicsService.getSubjectTeachers(filters),
    staleTime: 2 * 60 * 1000,
  })
}

export function useSubjectTeacher(id: string) {
  return useQuery({
    queryKey: ['subject-teacher', id],
    queryFn: () => academicsService.getSubjectTeacher(id),
    enabled: !!id,
  })
}

export function useCreateSubjectTeacher() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SubjectTeacherCreate) => academicsService.createSubjectTeacher(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-teachers'] })
    },
  })
}

export function useUpdateSubjectTeacher() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SubjectTeacherCreate> }) =>
      academicsService.updateSubjectTeacher(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-teachers'] })
    },
  })
}

export function useDeleteSubjectTeacher() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => academicsService.deleteSubjectTeacher(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-teachers'] })
    },
  })
}
