/**
 * useAcademics Hook
 * React Query hooks for academic data (grades, sections, academic years)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  academicsService,
  type AcademicYear,
  type Grade,
  type Section,
  type Subject,
  type GradeCreatePayload,
  type GradeUpdatePayload,
  type SectionCreatePayload,
  type SectionUpdatePayload,
} from '../services/api/academicsApi'

// =====================
// ACADEMIC YEARS
// =====================

export function useAcademicYears(params?: { is_current?: boolean; is_active?: boolean }) {
  return useQuery({
    queryKey: ['academicYears', params],
    queryFn: () => academicsService.getAcademicYears(params),
  })
}

export function useCurrentAcademicYear() {
  return useQuery({
    queryKey: ['currentAcademicYear'],
    queryFn: () => academicsService.getCurrentAcademicYear(),
  })
}

// =====================
// GRADES
// =====================

export function useGrades(params?: { academic_year?: string; is_active?: boolean }) {
  return useQuery({
    queryKey: ['grades', params],
    queryFn: () => academicsService.getGrades(params),
  })
}

export function useGrade(id: string) {
  return useQuery({
    queryKey: ['grade', id],
    queryFn: () => academicsService.getGrade(id),
    enabled: !!id,
  })
}

export function useCreateGrade() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: GradeCreatePayload) => academicsService.createGrade(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
    },
  })
}

export function useUpdateGrade() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: GradeUpdatePayload }) =>
      academicsService.updateGrade(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
    },
  })
}

export function useDeleteGrade() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => academicsService.deleteGrade(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
    },
  })
}

// =====================
// SECTIONS
// =====================

export function useSections(params?: { grade?: string; is_active?: boolean }) {
  return useQuery({
    queryKey: ['sections', params],
    queryFn: () => academicsService.getSections(params),
  })
}

export function useSection(id: string) {
  return useQuery({
    queryKey: ['section', id],
    queryFn: () => academicsService.getSection(id),
    enabled: !!id,
  })
}

export function useCreateSection() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: SectionCreatePayload) => academicsService.createSection(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sections'] })
    },
  })
}

export function useUpdateSection() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SectionUpdatePayload }) =>
      academicsService.updateSection(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sections'] })
    },
  })
}

export function useDeleteSection() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => academicsService.deleteSection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sections'] })
    },
  })
}

// =====================
// SUBJECTS
// =====================

export function useSubjects(params?: { grade?: string; is_active?: boolean; search?: string }) {
  return useQuery({
    queryKey: ['subjects', params],
    queryFn: () => academicsService.getSubjects(params),
  })
}

// Re-export types for convenience
export type {
  AcademicYear,
  Grade,
  Section,
  Subject,
  GradeCreatePayload,
  GradeUpdatePayload,
  SectionCreatePayload,
  SectionUpdatePayload,
}
