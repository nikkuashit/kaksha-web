/**
 * Grades Hooks
 *
 * Custom hooks for grades/exam data management using React hooks.
 */

import { useState, useEffect, useCallback } from 'react'
import { gradesService } from '../services/api/gradesApi'
import type {
  ExamType,
  GradingScale,
  Exam,
  ExamMarksResponse,
  ExamStudentMark,
  BulkMarksPayload,
  ClassPerformanceAnalytics,
  SubjectComparisonAnalytics,
  StudentProgressAnalytics,
  GradeDistributionAnalytics,
} from '../types/grades.types'

// ===================
// EXAM TYPES
// ===================
interface UseExamTypesReturn {
  examTypes: ExamType[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useExamTypes(): UseExamTypesReturn {
  const [examTypes, setExamTypes] = useState<ExamType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchExamTypes = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await gradesService.getExamTypes({ is_active: true })
      setExamTypes(response.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch exam types')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchExamTypes()
  }, [fetchExamTypes])

  return { examTypes, loading, error, refresh: fetchExamTypes }
}

// ===================
// GRADING SCALES
// ===================
interface UseGradingScalesReturn {
  gradingScales: GradingScale[]
  defaultScale: GradingScale | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useGradingScales(): UseGradingScalesReturn {
  const [gradingScales, setGradingScales] = useState<GradingScale[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGradingScales = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await gradesService.getGradingScales({ is_active: true })
      setGradingScales(response.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch grading scales')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchGradingScales()
  }, [fetchGradingScales])

  const defaultScale = gradingScales.find((s) => s.is_default) ?? null

  return { gradingScales, defaultScale, loading, error, refresh: fetchGradingScales }
}

// ===================
// EXAMS
// ===================
interface UseExamsOptions {
  examType?: string
  academicYear?: string
  classId?: string
  subject?: string
  teacherId?: string
}

interface UseExamsReturn {
  exams: Exam[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useExams(options: UseExamsOptions = {}): UseExamsReturn {
  const { examType, academicYear, classId, subject, teacherId } = options
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await gradesService.getExams({
        exam_type: examType,
        academic_year: academicYear,
        class_id: classId,
        subject,
        teacher: teacherId,
        is_active: true,
      })
      setExams(response.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch exams')
    } finally {
      setLoading(false)
    }
  }, [examType, academicYear, classId, subject, teacherId])

  useEffect(() => {
    fetchExams()
  }, [fetchExams])

  return { exams, loading, error, refresh: fetchExams }
}

// ===================
// MY EXAMS (for staff)
// ===================
interface UseMyExamsReturn {
  exams: Exam[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useMyExams(): UseMyExamsReturn {
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMyExams = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await gradesService.getMyExams()
      setExams(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch your exams')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMyExams()
  }, [fetchMyExams])

  return { exams, loading, error, refresh: fetchMyExams }
}

// ===================
// EXAM MARKS
// ===================
interface UseExamMarksReturn {
  data: ExamMarksResponse | null
  students: ExamStudentMark[]
  loading: boolean
  saving: boolean
  error: string | null
  isDirty: boolean
  refresh: () => Promise<void>
  updateStudentMark: (studentId: string, marks: number | null, isAbsent?: boolean) => void
  save: () => Promise<void>
}

export function useExamMarks(examId: string | null): UseExamMarksReturn {
  const [data, setData] = useState<ExamMarksResponse | null>(null)
  const [students, setStudents] = useState<ExamStudentMark[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDirty, setIsDirty] = useState(false)

  const fetchMarks = useCallback(async () => {
    if (!examId) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      const response = await gradesService.getMarksByExam(examId)
      setData(response)
      setStudents(response.students)
      setIsDirty(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch marks')
    } finally {
      setLoading(false)
    }
  }, [examId])

  const updateStudentMark = useCallback((studentId: string, marks: number | null, isAbsent = false) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student_id === studentId
          ? {
              ...s,
              marks_obtained: isAbsent ? null : marks,
              is_absent: isAbsent,
              percentage: marks !== null && data ? (marks / data.max_marks) * 100 : null,
            }
          : s
      )
    )
    setIsDirty(true)
  }, [data])

  const save = useCallback(async () => {
    if (!examId) {return}
    try {
      setSaving(true)
      setError(null)

      const payload: BulkMarksPayload = {
        exam_id: examId,
        marks: students.map((s) => ({
          student_id: s.student_id,
          marks_obtained: s.marks_obtained,
          is_absent: s.is_absent,
          remarks: s.remarks,
        })),
      }

      await gradesService.bulkUpdateMarks(payload)
      setIsDirty(false)
      await fetchMarks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save marks')
      throw err
    } finally {
      setSaving(false)
    }
  }, [examId, students, fetchMarks])

  useEffect(() => {
    fetchMarks()
  }, [fetchMarks])

  return {
    data,
    students,
    loading,
    saving,
    error,
    isDirty,
    refresh: fetchMarks,
    updateStudentMark,
    save,
  }
}

// ===================
// GRADES ANALYTICS
// ===================
interface UseGradesAnalyticsReturn {
  classPerformance: ClassPerformanceAnalytics | null
  subjectComparison: SubjectComparisonAnalytics | null
  gradeDistribution: GradeDistributionAnalytics | null
  loading: boolean
  error: string | null
  fetchClassPerformance: (classId: string, academicYear?: string, subject?: string, examType?: string) => Promise<void>
  fetchSubjectComparison: (classId: string, academicYear?: string, examType?: string) => Promise<void>
  fetchGradeDistribution: (examId?: string, classId?: string, academicYear?: string) => Promise<void>
}

export function useGradesAnalytics(): UseGradesAnalyticsReturn {
  const [classPerformance, setClassPerformance] = useState<ClassPerformanceAnalytics | null>(null)
  const [subjectComparison, setSubjectComparison] = useState<SubjectComparisonAnalytics | null>(null)
  const [gradeDistribution, setGradeDistribution] = useState<GradeDistributionAnalytics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchClassPerformance = useCallback(
    async (classId: string, academicYear?: string, subject?: string, examType?: string) => {
      try {
        setLoading(true)
        setError(null)
        const data = await gradesService.getClassPerformance({
          class_id: classId,
          academic_year: academicYear,
          subject,
          exam_type: examType,
        })
        setClassPerformance(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch class performance')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const fetchSubjectComparison = useCallback(
    async (classId: string, academicYear?: string, examType?: string) => {
      try {
        setLoading(true)
        setError(null)
        const data = await gradesService.getSubjectComparison({
          class_id: classId,
          academic_year: academicYear,
          exam_type: examType,
        })
        setSubjectComparison(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch subject comparison')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const fetchGradeDistribution = useCallback(
    async (examId?: string, classId?: string, academicYear?: string) => {
      try {
        setLoading(true)
        setError(null)
        const data = await gradesService.getGradeDistribution({
          exam_id: examId,
          class_id: classId,
          academic_year: academicYear,
        })
        setGradeDistribution(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch grade distribution')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return {
    classPerformance,
    subjectComparison,
    gradeDistribution,
    loading,
    error,
    fetchClassPerformance,
    fetchSubjectComparison,
    fetchGradeDistribution,
  }
}

// ===================
// STUDENT PROGRESS
// ===================
interface UseStudentProgressReturn {
  progress: StudentProgressAnalytics | null
  loading: boolean
  error: string | null
  fetch: (studentId: string, academicYear?: string, subject?: string) => Promise<void>
}

export function useStudentProgress(): UseStudentProgressReturn {
  const [progress, setProgress] = useState<StudentProgressAnalytics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async (studentId: string, academicYear?: string, subject?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await gradesService.getStudentProgress(studentId, {
        academic_year: academicYear,
        subject,
      })
      setProgress(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch student progress')
    } finally {
      setLoading(false)
    }
  }, [])

  return { progress, loading, error, fetch }
}
