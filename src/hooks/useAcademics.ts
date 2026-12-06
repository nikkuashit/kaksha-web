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
  type AllocationConstraints,
  type AllocationCommitPayload,
  type ExamBulkCreatePayload,
  type SubjectOverrideCreatePayload,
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

// =====================
// STUDENTS
// =====================

export function useStudents(params?: any) {
  return useQuery({
    queryKey: ['students', params],
    queryFn: () => academicsService.getStudents(params),
  })
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: ['student', id],
    queryFn: () => academicsService.getStudent(id),
    enabled: !!id,
  })
}

export function useMyStudentProfile() {
  return useQuery({
    queryKey: ['my-student-profile'],
    queryFn: () => academicsService.getMyStudentProfile(),
  })
}

export function useUpdateMyStudentProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { phone?: string; address_line1?: string }) =>
      academicsService.updateMyStudentProfile(data),
    onSuccess: (data) => {
      queryClient.setQueryData(['my-student-profile'], data)
    },
  })
}

export function useUpdateStudent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      academicsService.updateStudent(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['student', variables.id] })
    },
  })
}

// =====================
// ALLOCATION (Grade Pool → Sections)
// =====================

export function usePoolStudents(gradeId: string) {
  return useQuery({
    queryKey: ['poolStudents', gradeId],
    queryFn: () => academicsService.getPoolStudents(gradeId),
    enabled: !!gradeId,
  })
}

export function useAllocationPreview() {
  return useMutation({
    mutationFn: ({
      gradeId,
      constraints,
      studentIds,
    }: {
      gradeId: string
      constraints?: AllocationConstraints
      studentIds?: string[] | null
    }) => academicsService.getAllocationPreview(gradeId, constraints, studentIds),
  })
}

export function useCommitAllocation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ gradeId, payload }: { gradeId: string; payload: AllocationCommitPayload }) =>
      academicsService.commitAllocation(gradeId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['poolStudents', variables.gradeId] })
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['sections'] })
    },
  })
}

// =====================
// EXAM BULK CREATE
// =====================

export function useCreateGradeExams() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ gradeId, payload }: { gradeId: string; payload: ExamBulkCreatePayload }) =>
      academicsService.createGradeExams(gradeId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
    },
  })
}

// =====================
// SUBJECT OVERRIDES
// =====================

export function useSubjectOverrides(sectionId: string) {
  return useQuery({
    queryKey: ['subjectOverrides', sectionId],
    queryFn: () => academicsService.getSubjectOverrides(sectionId),
    enabled: !!sectionId,
  })
}

export function useAddSubjectOverride() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sectionId, payload }: { sectionId: string; payload: SubjectOverrideCreatePayload }) =>
      academicsService.addSubjectOverride(sectionId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['subjectOverrides', variables.sectionId] })
    },
  })
}

export function useRemoveSubjectOverride() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sectionId, overrideId }: { sectionId: string; overrideId: string }) =>
      academicsService.removeSubjectOverride(sectionId, overrideId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['subjectOverrides', variables.sectionId] })
    },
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
