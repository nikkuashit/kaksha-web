/**
 * Timetable Management Hooks
 * React Query hooks for timetable/schedule-related data fetching and mutations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { timetableService } from '../services/api/timetableApi'
import type {
  Period,
  PeriodCreate,
  PeriodUpdate,
  PeriodFilters,
  TimetableTemplate,
  TimetableTemplateCreate,
  TimetableTemplateUpdate,
  TimetableTemplateFilters,
  TimetableEntry,
  TimetableEntryCreate,
  TimetableEntryUpdate,
  TimetableEntryFilters,
  BulkTimetableEntry,
  SubstitutionEntry,
  SubstitutionEntryCreate,
  SubstitutionEntryUpdate,
  SubstitutionFilters,
  DayOfWeek,
} from '../types/timetable.types'

// ===================
// PERIODS
// ===================

export function usePeriods(filters?: PeriodFilters) {
  return useQuery({
    queryKey: ['periods', filters],
    queryFn: () => timetableService.getPeriods(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function usePeriod(id: string) {
  return useQuery({
    queryKey: ['period', id],
    queryFn: () => timetableService.getPeriod(id),
    enabled: !!id,
  })
}

export function useCreatePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: PeriodCreate) => timetableService.createPeriod(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['periods'] })
    },
  })
}

export function useUpdatePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PeriodUpdate }) =>
      timetableService.updatePeriod(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['periods'] })
      queryClient.invalidateQueries({ queryKey: ['period', variables.id] })
    },
  })
}

export function useDeletePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.deletePeriod(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['periods'] })
    },
  })
}

// ===================
// TIMETABLE TEMPLATES
// ===================

export function useTimetableTemplates(filters?: TimetableTemplateFilters) {
  return useQuery({
    queryKey: ['timetableTemplates', filters],
    queryFn: () => timetableService.getTimetableTemplates(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useTimetableTemplate(id: string) {
  return useQuery({
    queryKey: ['timetableTemplate', id],
    queryFn: () => timetableService.getTimetableTemplate(id),
    enabled: !!id,
  })
}

export function useCreateTimetableTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: TimetableTemplateCreate) =>
      timetableService.createTimetableTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableTemplates'] })
    },
  })
}

export function useUpdateTimetableTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TimetableTemplateUpdate }) =>
      timetableService.updateTimetableTemplate(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['timetableTemplates'] })
      queryClient.invalidateQueries({ queryKey: ['timetableTemplate', variables.id] })
    },
  })
}

export function useDeleteTimetableTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.deleteTimetableTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableTemplates'] })
    },
  })
}

export function useSetDefaultTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.setDefaultTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableTemplates'] })
    },
  })
}

// ===================
// TIMETABLE ENTRIES
// ===================

export function useTimetableEntries(filters?: TimetableEntryFilters) {
  return useQuery({
    queryKey: ['timetableEntries', filters],
    queryFn: () => timetableService.getTimetableEntries(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useTimetableEntry(id: string) {
  return useQuery({
    queryKey: ['timetableEntry', id],
    queryFn: () => timetableService.getTimetableEntry(id),
    enabled: !!id,
  })
}

export function useCreateEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: TimetableEntryCreate) => timetableService.createTimetableEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableEntries'] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
    },
  })
}

export function useUpdateEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TimetableEntryUpdate }) =>
      timetableService.updateTimetableEntry(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['timetableEntries'] })
      queryClient.invalidateQueries({ queryKey: ['timetableEntry', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
    },
  })
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.deleteTimetableEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableEntries'] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
    },
  })
}

export function useBulkCreateEntries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ templateId, entries }: { templateId: string; entries: BulkTimetableEntry[] }) =>
      timetableService.bulkCreateEntries(templateId, entries),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetableEntries'] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
    },
  })
}

export function useSectionTimetable(sectionId: string, templateId?: string, dayOfWeek?: DayOfWeek) {
  return useQuery({
    queryKey: ['sectionTimetable', sectionId, templateId, dayOfWeek],
    queryFn: () => timetableService.getSectionTimetable(sectionId, templateId, dayOfWeek),
    enabled: !!sectionId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useTeacherSchedule(teacherId: string, templateId?: string) {
  return useQuery({
    queryKey: ['teacherSchedule', teacherId, templateId],
    queryFn: () => timetableService.getTeacherSchedule(teacherId, templateId),
    enabled: !!teacherId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useMySchedule() {
  return useQuery({
    queryKey: ['mySchedule'],
    queryFn: () => timetableService.getMySchedule(),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useMySectionWeekly(studentId?: string) {
  return useQuery({
    queryKey: ['mySectionWeekly', studentId],
    queryFn: () => timetableService.getMySectionWeekly(studentId),
    staleTime: 2 * 60 * 1000,
  })
}

export function useSectionWeekly(sectionId: string, templateId?: string) {
  return useQuery({
    queryKey: ['sectionWeekly', sectionId, templateId],
    queryFn: () => timetableService.getSectionWeekly(sectionId, templateId),
    enabled: !!sectionId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

// ===================
// SUBSTITUTIONS
// ===================

export function useSubstitutions(filters?: SubstitutionFilters) {
  return useQuery({
    queryKey: ['substitutions', filters],
    queryFn: () => timetableService.getSubstitutions(filters),
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}

export function useSubstitution(id: string) {
  return useQuery({
    queryKey: ['substitution', id],
    queryFn: () => timetableService.getSubstitution(id),
    enabled: !!id,
  })
}

export function useCreateSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SubstitutionEntryCreate) => timetableService.createSubstitution(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['substitutions'] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
      queryClient.invalidateQueries({ queryKey: ['mySchedule'] })
    },
  })
}

export function useUpdateSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SubstitutionEntryUpdate }) =>
      timetableService.updateSubstitution(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['substitutions'] })
      queryClient.invalidateQueries({ queryKey: ['substitution', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
      queryClient.invalidateQueries({ queryKey: ['mySchedule'] })
    },
  })
}

export function useDeleteSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.deleteSubstitution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['substitutions'] })
      queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
      queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
      queryClient.invalidateQueries({ queryKey: ['mySchedule'] })
    },
  })
}

function invalidateSubstitutionViews(queryClient: ReturnType<typeof useQueryClient>, id: string) {
  queryClient.invalidateQueries({ queryKey: ['substitutions'] })
  queryClient.invalidateQueries({ queryKey: ['substitution', id] })
  queryClient.invalidateQueries({ queryKey: ['sectionTimetable'] })
  queryClient.invalidateQueries({ queryKey: ['teacherSchedule'] })
  queryClient.invalidateQueries({ queryKey: ['mySchedule'] })
}

export function useApproveSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.approveSubstitution(id),
    onSuccess: (_, id) => invalidateSubstitutionViews(queryClient, id),
  })
}

export function useCompleteSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.completeSubstitution(id),
    onSuccess: (_, id) => invalidateSubstitutionViews(queryClient, id),
  })
}

export function useCancelSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => timetableService.cancelSubstitution(id),
    onSuccess: (_, id) => invalidateSubstitutionViews(queryClient, id),
  })
}
