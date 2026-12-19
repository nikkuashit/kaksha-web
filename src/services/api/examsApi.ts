/**
 * Exams API Service
 * Handles all exam-related API calls
 */

import axios from 'axios'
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
  GradeRange,
  ExamListItem,
  ExamDetail,
  ExamCreate,
  ExamUpdate,
  ExamFilters,
  StudentMark,
  StudentMarkCreate,
  StudentMarkUpdate,
  StudentMarkFilters,
  BulkMarkEntry,
  ExamMarkEntry,
  PaginatedExams,
  PaginatedStudentMarks,
} from '../../types/exams.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class ExamsService {
  // ===================
  // EXAM TYPES
  // ===================
  async getExamTypes(filters?: ExamTypeFilters): Promise<ExamType[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getExamType(id: string): Promise<ExamType> {
    const response = await axios.get(`${API_BASE_URL}/academics/exam-types/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExamType(data: ExamTypeCreate): Promise<ExamType> {
    const response = await axios.post(`${API_BASE_URL}/academics/exam-types/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExamType(id: string, data: ExamTypeUpdate): Promise<ExamType> {
    const response = await axios.patch(`${API_BASE_URL}/academics/exam-types/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteExamType(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/exam-types/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // GRADING SCALES
  // ===================
  async getGradingScales(filters?: GradingScaleFilters): Promise<GradingScale[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getGradingScale(id: string): Promise<GradingScale> {
    const response = await axios.get(`${API_BASE_URL}/academics/grading-scales/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createGradingScale(data: GradingScaleCreate): Promise<GradingScale> {
    const response = await axios.post(`${API_BASE_URL}/academics/grading-scales/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateGradingScale(id: string, data: GradingScaleUpdate): Promise<GradingScale> {
    const response = await axios.patch(`${API_BASE_URL}/academics/grading-scales/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteGradingScale(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/grading-scales/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async addGradeRange(scaleId: string, data: GradeRangeCreate): Promise<GradeRange> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/grading-scales/${scaleId}/add-range/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // EXAMS
  // ===================
  async getExams(filters?: ExamFilters): Promise<PaginatedExams> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getExam(id: string): Promise<ExamDetail> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createExam(data: ExamCreate): Promise<ExamListItem> {
    const response = await axios.post(`${API_BASE_URL}/academics/exams/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateExam(id: string, data: ExamUpdate): Promise<ExamListItem> {
    const response = await axios.patch(`${API_BASE_URL}/academics/exams/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteExam(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/exams/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async getMyExams(): Promise<ExamListItem[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/exams/my-exams/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async publishExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_published: true })
  }

  async lockExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_locked: true })
  }

  async unlockExam(id: string): Promise<ExamListItem> {
    return this.updateExam(id, { is_locked: false })
  }

  // ===================
  // STUDENT MARKS
  // ===================
  async getStudentMarks(filters?: StudentMarkFilters): Promise<PaginatedStudentMarks> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getStudentMark(id: string): Promise<StudentMark> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createStudentMark(data: StudentMarkCreate): Promise<StudentMark> {
    const response = await axios.post(`${API_BASE_URL}/academics/student-marks/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateStudentMark(id: string, data: StudentMarkUpdate): Promise<StudentMark> {
    const response = await axios.patch(`${API_BASE_URL}/academics/student-marks/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteStudentMark(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/student-marks/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  /**
   * The API answers with an object ({exam_id, exam_name, max_marks, stats, students: [...]}), not a bare list:
   * return just the student rows the marks sheet renders (a bare array is accepted too).
   */
  async getMarksByExam(examId: string): Promise<ExamMarkEntry[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/by-exam/`, {
      headers: getAuthHeaders(),
      params: { exam_id: examId },
    })
    const data = response.data as ExamMarkEntry[] | { students?: ExamMarkEntry[] } | null
    if (Array.isArray(data)) {return data}
    return Array.isArray(data?.students) ? data.students : []
  }

  async bulkCreateMarks(
    examId: string,
    marks: BulkMarkEntry[]
  ): Promise<{ created: number; updated: number }> {
    // The API's action is student-marks/bulk/ (there is no bulk-create). Marks entered here are final: 'submitted'
    // marks are the ones report cards, results and analytics count; a 'draft' would sit unused.
    const response = await axios.post(
      `${API_BASE_URL}/academics/student-marks/bulk/`,
      {
        exam_id: examId,
        marks: marks.map((m) => ({ ...m, status: 'submitted' })),
      },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // ANALYTICS & REPORTS
  // ===================
  async getExamStatistics(examId: string): Promise<{
    total_students: number
    marks_entered: number
    pending_marks: number
    average_marks: number
    highest_marks: number
    lowest_marks: number
    pass_count: number
    fail_count: number
    pass_percentage: number
  }> {
    // No dedicated statistics endpoint: derive from the exam's marks sheet
    const response = await axios.get(`${API_BASE_URL}/academics/student-marks/by-exam/`, {
      headers: getAuthHeaders(),
      params: { exam_id: examId },
    })
    const sheet = response.data as {
      max_marks: number
      passing_marks: number | null
      stats: { total_students: number; marks_entered: number; pending: number; average: number; highest: number; lowest: number }
      students: Array<{ marks_obtained: number | null }>
    }
    const entered = sheet.students.filter((st) => st.marks_obtained !== null)
    const passMark = sheet.passing_marks ?? sheet.max_marks * 0.4
    const pass_count = entered.filter((st) => (st.marks_obtained as number) >= passMark).length
    return {
      total_students: sheet.stats.total_students,
      marks_entered: sheet.stats.marks_entered,
      pending_marks: sheet.stats.pending,
      average_marks: sheet.stats.average,
      highest_marks: sheet.stats.highest,
      lowest_marks: sheet.stats.lowest,
      pass_count,
      fail_count: entered.length - pass_count,
      pass_percentage: entered.length ? Math.round((pass_count / entered.length) * 10000) / 100 : 0,
    }
  }

  async getStudentReportCard(
    studentId: string,
    academicYearId: string
  ): Promise<{
    student_name: string
    roll_number: string
    class_name: string
    academic_year: string
    results: Array<{
      exam_type: string
      subjects: Array<{
        subject_name: string
        max_marks: number
        marks_obtained: number | null
        percentage: number | null
        grade: string | null
      }>
      total_percentage: number
    }>
    overall_percentage: number
    overall_grade: string | null
  }> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/student-marks/report-card/`,
      {
        headers: getAuthHeaders(),
        params: { student_id: studentId, academic_year_id: academicYearId },
      }
    )
    return response.data
  }

  // ===================
  // REPORT CARDS & BULK OPERATIONS
  // ===================
  // Real backend contract (reports app): generating a report card is a
  // 2-step flow - POST generate/ creates the ReportCard record(s) (needs a
  // "term" label + one or more exam_type_ids), then GET the resulting
  // record's download/ action for the actual PDF bytes. These functions
  // hide that behind a single call, using the selected exam's own name/type
  // as the term/exam-type-ids (one exam == one report card term here).
  async generateReportCard(
    studentId: string,
    academicYearId: string,
    examTypeIds: string[],
    term: string,
    format: { board?: string; language?: string } = {}
  ): Promise<Blob> {
    // One card per student per academic year: `term` is the year's name and every exam type so far is a column.
    // Generating again later (after more exams) updates the same card.
    const generateResponse = await axios.post(
      `${API_BASE_URL}/reports/report-cards/generate/`,
      {
        student_id: studentId,
        academic_year_id: academicYearId,
        term,
        exam_type_ids: examTypeIds,
      },
      { headers: getAuthHeaders() }
    )

    const reportCardId = generateResponse.data?.report_cards?.[0]?.id
    if (!reportCardId) {
      throw new Error('Report card generation did not return a report card id')
    }

    const downloadResponse = await axios.get(
      `${API_BASE_URL}/reports/report-cards/${reportCardId}/download/`,
      {
        headers: getAuthHeaders(),
        responseType: 'blob',
        // blank = the school's default board/language (set in Settings)
        params: {
          ...(format.board ? { board: format.board } : {}),
          ...(format.language ? { language: format.language } : {}),
        },
      }
    )
    return downloadResponse.data
  }

  /** The exam types a report card for this section can be built from (published or not), with exam counts. */
  async getReportCardExamTypes(sectionId: string, academicYearId?: string): Promise<{
    id: string
    name: string
    code: string
    exams: number
    published: number
  }[]> {
    const response = await axios.get(`${API_BASE_URL}/reports/report-cards/exam-types/`, {
      headers: getAuthHeaders(),
      params: { section_id: sectionId, ...(academicYearId ? { academic_year_id: academicYearId } : {}) },
    })
    return response.data.results ?? []
  }

  async bulkGenerateReportCards(
    sectionId: string,
    academicYearId: string,
    examTypeIds: string[],
    term: string,
    format: { board?: string; language?: string; watermark?: { enabled: true; text: string } } = {}
  ): Promise<Blob> {
    const response = await axios.post(
      `${API_BASE_URL}/reports/report-cards/generate-bulk/`,
      {
        section_id: sectionId,
        academic_year_id: academicYearId,
        term,
        exam_type_ids: examTypeIds,
        ...(format.board ? { board: format.board } : {}),
        ...(format.language ? { language: format.language } : {}),
        ...(format.watermark ? { watermark: format.watermark } : {}),
      },
      {
        headers: getAuthHeaders(),
        responseType: 'blob',
      }
    )
    return response.data
  }


  async publishResults(
    examId: string,
    notifyParents: boolean = false
  ): Promise<{ message: string; published: boolean; notifications_sent?: number }> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/exams/${examId}/publish/`,
      { notify_parents: notifyParents },
      { headers: getAuthHeaders() }
    )
    return {
      message: response.data.message,
      published: response.data.is_published === true,
      notifications_sent: response.data.notifications_sent,
    }
  }

  // ===================
  // CLASS & EXAM ANALYTICS
  // ===================
  async getClassAnalytics(
    classId: string,
    examTypeId?: string,
    academicYearId?: string
  ): Promise<{
    class_id: string
    class_name: string
    exam_type_name?: string
    academic_year: string
    total_students: number
    average_percentage: number
    pass_rate: number
    fail_count: number
    grade_distribution: Array<{ grade: string; count: number; percentage: number }>
    top_performers: Array<{
      student_id: string
      student_name: string
      roll_number: string
      percentage: number
      rank: number
    }>
  }> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/analytics/class/${classId}/`,
      {
        headers: getAuthHeaders(),
        params: { exam_type_id: examTypeId, academic_year_id: academicYearId },
      }
    )
    const d = response.data as {
      section: { id: string; name: string; academic_year?: string }
      statistics: { total_students?: number; average_percentage?: number; pass_rate?: number }
      grade_distribution?: Record<string, number>
      top_performers?: Array<{ student_id: string; student_name: string; roll_number: string; percentage: number; rank: number }>
    }
    const stats = d.statistics ?? {}
    const gradeCounts = Object.entries(d.grade_distribution ?? {})
    const gradeTotal = gradeCounts.reduce((a, [, c]) => a + c, 0)
    const total = stats.total_students ?? 0
    const passRate = stats.pass_rate ?? 0
    return {
      class_id: d.section.id,
      class_name: d.section.name,
      academic_year: d.section.academic_year ?? '',
      total_students: total,
      average_percentage: stats.average_percentage ?? 0,
      pass_rate: passRate,
      fail_count: Math.round((total * (100 - passRate)) / 100),
      grade_distribution: gradeCounts.map(([grade, count]) => ({
        grade,
        count,
        percentage: gradeTotal ? Math.round((count / gradeTotal) * 10000) / 100 : 0,
      })),
      top_performers: (d.top_performers ?? []).map((t) => ({
        student_id: t.student_id,
        student_name: t.student_name,
        roll_number: t.roll_number,
        percentage: t.percentage,
        rank: t.rank,
      })),
    }
  }

  async compareExamTypes(
    classId: string,
    examTypeIds: string[],
    academicYearId: string
  ): Promise<{
    class_name: string
    academic_year: string
    comparisons: Array<{
      exam_type_id: string
      exam_type_name: string
      average_percentage: number
      pass_rate: number
      highest_score: number
      lowest_score: number
      total_students: number
    }>
  }> {
    // Composed from the per-class analytics endpoint, one call per exam type
    const examTypes = await this.getExamTypes()
    const nameOf = new Map(examTypes.map((t) => [t.id, t.name]))
    const results = await Promise.all(
      examTypeIds.map(async (examTypeId) => {
        const response = await axios.get(`${API_BASE_URL}/academics/analytics/class/${classId}/`, {
          headers: getAuthHeaders(),
          params: { exam_type_id: examTypeId, academic_year_id: academicYearId },
        })
        return { examTypeId, data: response.data }
      })
    )
    return {
      class_name: results[0]?.data.section?.name ?? '',
      academic_year: results[0]?.data.section?.academic_year ?? '',
      comparisons: results.map(({ examTypeId, data }) => ({
        exam_type_id: examTypeId,
        exam_type_name: nameOf.get(examTypeId) ?? '',
        average_percentage: data.statistics?.average_percentage ?? 0,
        pass_rate: data.statistics?.pass_rate ?? 0,
        highest_score: data.statistics?.highest_percentage ?? 0,
        lowest_score: data.statistics?.lowest_percentage ?? 0,
        total_students: data.statistics?.total_students ?? 0,
      })),
    }
  }

  async getAtRiskStudents(
    classId: string,
    threshold: number = 40,
    academicYearId?: string
  ): Promise<{
    class_name: string
    threshold: number
    students: Array<{
      student_id: string
      student_name: string
      roll_number: string
      average_percentage: number
      failing_subjects: number
      total_subjects: number
      status: 'critical' | 'warning' | 'attention'
    }>
  }> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/analytics/at-risk-students/`,
      {
        headers: getAuthHeaders(),
        params: { class_id: classId, threshold, academic_year_id: academicYearId },
      }
    )
    return response.data
  }

  async getStudentPerformanceTrend(
    studentId: string,
    academicYearId: string
  ): Promise<{
    student_name: string
    roll_number: string
    class_name: string
    trend_data: Array<{
      exam_type_id: string
      exam_type_name: string
      exam_date: string
      percentage: number
      grade: string | null
      rank: number | null
    }>
    overall_trend: 'improving' | 'declining' | 'stable'
    average_percentage: number
  }> {
    // The API reports on the student's own current academic year, so academicYearId is not sent
    void academicYearId
    const response = await axios.get(`${API_BASE_URL}/academics/analytics/student/${studentId}/`, {
      headers: getAuthHeaders(),
    })
    const d = response.data as {
      student: { name: string; roll_number: string; class: string }
      overall_performance: { trend: 'improving' | 'declining' | 'stable' }
      exam_wise_performance: Array<{
        exam_type: string
        exam_type_code: string
        percentage: number
        grade: string | null
        rank: number | null
        date: string
      }>
    }
    const trend_data = d.exam_wise_performance.map((e) => ({
      exam_type_id: e.exam_type_code,
      exam_type_name: e.exam_type,
      exam_date: e.date,
      percentage: e.percentage,
      grade: e.grade,
      rank: e.rank,
    }))
    const avg = trend_data.length ? trend_data.reduce((a, t) => a + t.percentage, 0) / trend_data.length : 0
    return {
      student_name: d.student.name,
      roll_number: d.student.roll_number,
      class_name: d.student.class,
      trend_data,
      overall_trend: d.overall_performance.trend,
      average_percentage: Math.round(avg * 100) / 100,
    }
  }

  // ===================
  // PARENT RESULTS VIEW
  // ===================
  async getMyChildrenResults(academicYearId?: string): Promise<
    Array<{
      student_id: string
      student_name: string
      roll_number: string
      class_name: string
      overall_percentage: number
      overall_grade: string | null
      latest_exam_date: string | null
      total_exams: number
      completed_exams: number
    }>
  > {
    const response = await axios.get(
      `${API_BASE_URL}/academics/student-marks/my-children-results/`,
      {
        headers: getAuthHeaders(),
        params: { academic_year_id: academicYearId },
      }
    )
    return response.data
  }
}

export const examsService = new ExamsService()
export default examsService
