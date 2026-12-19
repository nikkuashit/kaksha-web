/**
 * Exam Management Hooks
 * React Query hooks for exam-related data fetching and mutations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { examsService } from '../services/api/examsApi'
import type {
  ExamType,
  ExamTypeCreate,
  ExamTypeUpdate,
  ExamTypeFilters,
  GradingScale,
  GradingScaleCreate,
  GradingScaleUpdate,
  GradingScaleFilters,
  GradeRangeCreate,
  ExamListItem,
  ExamDetail,
  ExamCreate,
  ExamUpdate,
  ExamFilters,
  StudentMarkCreate,
  StudentMarkUpdate,
  BulkMarkEntry,
  ExamMarkEntry,
} from '../types/exams.types'

// ===================
// EXAM TYPES
// ===================

export function useExamTypes(filters?: ExamTypeFilters) {
  return useQuery({
    queryKey: ['examTypes', filters],
    queryFn: () => examsService.getExamTypes(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useExamType(id: string) {
  return useQuery({
    queryKey: ['examType', id],
    queryFn: () => examsService.getExamType(id),
    enabled: !!id,
  })
}

export function useCreateExamType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ExamTypeCreate) => examsService.createExamType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examTypes'] })
    },
  })
}

export function useUpdateExamType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExamTypeUpdate }) =>
      examsService.updateExamType(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['examTypes'] })
      queryClient.invalidateQueries({ queryKey: ['examType', variables.id] })
    },
  })
}

export function useDeleteExamType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.deleteExamType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examTypes'] })
    },
  })
}

// ===================
// GRADING SCALES
// ===================

export function useGradingScales(filters?: GradingScaleFilters) {
  return useQuery({
    queryKey: ['gradingScales', filters],
    queryFn: () => examsService.getGradingScales(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useGradingScale(id: string) {
  return useQuery({
    queryKey: ['gradingScale', id],
    queryFn: () => examsService.getGradingScale(id),
    enabled: !!id,
  })
}

export function useCreateGradingScale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: GradingScaleCreate) => examsService.createGradingScale(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gradingScales'] })
    },
  })
}

export function useUpdateGradingScale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: GradingScaleUpdate }) =>
      examsService.updateGradingScale(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['gradingScales'] })
      queryClient.invalidateQueries({ queryKey: ['gradingScale', variables.id] })
    },
  })
}

export function useDeleteGradingScale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.deleteGradingScale(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gradingScales'] })
    },
  })
}

export function useAddGradeRange() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ scaleId, data }: { scaleId: string; data: GradeRangeCreate }) =>
      examsService.addGradeRange(scaleId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['gradingScales'] })
      queryClient.invalidateQueries({ queryKey: ['gradingScale', variables.scaleId] })
    },
  })
}

// ===================
// EXAMS
// ===================

export function useExams(filters?: ExamFilters) {
  return useQuery({
    queryKey: ['exams', filters],
    queryFn: () => examsService.getExams(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useExam(id: string) {
  return useQuery({
    queryKey: ['exam', id],
    queryFn: () => examsService.getExam(id),
    enabled: !!id,
  })
}

export function useMyExams() {
  return useQuery({
    queryKey: ['myExams'],
    queryFn: () => examsService.getMyExams(),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useCreateExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ExamCreate) => examsService.createExam(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['myExams'] })
    },
  })
}

export function useUpdateExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExamUpdate }) =>
      examsService.updateExam(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['exam', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['myExams'] })
    },
  })
}

export function useDeleteExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.deleteExam(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['myExams'] })
    },
  })
}

export function usePublishExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.publishExam(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['exam', id] })
    },
  })
}

export function useLockExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.lockExam(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['exam', id] })
    },
  })
}

export function useUnlockExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => examsService.unlockExam(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['exam', id] })
    },
  })
}

// ===================
// STUDENT MARKS
// ===================

export function useExamMarks(examId: string) {
  return useQuery({
    queryKey: ['examMarks', examId],
    queryFn: () => examsService.getMarksByExam(examId),
    enabled: !!examId,
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}

export function useCreateStudentMark() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: StudentMarkCreate) => examsService.createStudentMark(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['examMarks', variables.exam] })
      queryClient.invalidateQueries({ queryKey: ['exam', variables.exam] })
    },
  })
}

export function useUpdateStudentMark() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data, examId }: { id: string; data: StudentMarkUpdate; examId: string }) =>
      examsService.updateStudentMark(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['examMarks', variables.examId] })
      queryClient.invalidateQueries({ queryKey: ['exam', variables.examId] })
    },
  })
}

export function useBulkCreateMarks() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ examId, marks }: { examId: string; marks: BulkMarkEntry[] }) =>
      examsService.bulkCreateMarks(examId, marks),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['examMarks', variables.examId] })
      queryClient.invalidateQueries({ queryKey: ['exam', variables.examId] })
      queryClient.invalidateQueries({ queryKey: ['exams'] })
    },
  })
}

// ===================
// ANALYTICS & REPORTS
// ===================

export function useExamStatistics(examId: string) {
  return useQuery({
    queryKey: ['examStatistics', examId],
    queryFn: () => examsService.getExamStatistics(examId),
    enabled: !!examId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useStudentReportCard(studentId: string, academicYearId: string) {
  return useQuery({
    queryKey: ['studentReportCard', studentId, academicYearId],
    queryFn: () => examsService.getStudentReportCard(studentId, academicYearId),
    enabled: !!studentId && !!academicYearId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ===================
// REPORT CARDS & BULK OPERATIONS
// ===================

export function useGenerateReportCard() {
  return useMutation({
    mutationFn: ({
      studentId,
      academicYearId,
      examTypeIds,
      term,
      board,
      language,
    }: {
      studentId: string
      academicYearId: string
      examTypeIds: string[]
      term: string
      board?: string
      language?: string
    }) => examsService.generateReportCard(studentId, academicYearId, examTypeIds, term, { board, language }),
  })
}

export function useBulkGenerateReportCards() {
  return useMutation({
    mutationFn: ({
      sectionId,
      academicYearId,
      examTypeIds,
      term,
      board,
      language,
      watermark,
    }: {
      sectionId: string
      academicYearId: string
      examTypeIds: string[]
      term: string
      board?: string
      language?: string
      watermark?: { enabled: true; text: string }
    }) => examsService.bulkGenerateReportCards(sectionId, academicYearId, examTypeIds, term, { board, language, watermark }),
  })
}

export function usePublishResults() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ examId, notifyParents }: { examId: string; notifyParents: boolean }) =>
      examsService.publishResults(examId, notifyParents),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['exam', variables.examId] })
      queryClient.invalidateQueries({ queryKey: ['exams'] })
    },
  })
}

// ===================
// CLASS & EXAM ANALYTICS
// ===================

export function useClassAnalytics(
  classId: string,
  examTypeId?: string,
  academicYearId?: string
) {
  return useQuery({
    queryKey: ['classAnalytics', classId, examTypeId, academicYearId],
    queryFn: () => examsService.getClassAnalytics(classId, examTypeId, academicYearId),
    enabled: !!classId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useCompareExamTypes(
  classId: string,
  examTypeIds: string[],
  academicYearId: string
) {
  return useQuery({
    queryKey: ['compareExamTypes', classId, examTypeIds, academicYearId],
    queryFn: () => examsService.compareExamTypes(classId, examTypeIds, academicYearId),
    enabled: !!classId && examTypeIds.length > 0 && !!academicYearId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useAtRiskStudents(classId: string, threshold = 40, academicYearId?: string) {
  return useQuery({
    queryKey: ['atRiskStudents', classId, threshold, academicYearId],
    queryFn: () => examsService.getAtRiskStudents(classId, threshold, academicYearId),
    enabled: !!classId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useStudentPerformanceTrend(studentId: string, academicYearId: string) {
  return useQuery({
    queryKey: ['studentPerformanceTrend', studentId, academicYearId],
    queryFn: () => examsService.getStudentPerformanceTrend(studentId, academicYearId),
    enabled: !!studentId && !!academicYearId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ===================
// PARENT RESULTS VIEW
// ===================

export function useMyChildrenResults(academicYearId?: string) {
  return useQuery({
    queryKey: ['myChildrenResults', academicYearId],
    queryFn: () => examsService.getMyChildrenResults(academicYearId),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}
