/**
 * Admin Report Cards Page
 * Generate and view student report cards
 */

import { useState, useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  FileText,
  Download,
  Printer,
  Users,
  BookOpen,
  GraduationCap,
  Search,
  Loader2,
} from 'lucide-react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { useGrades, useSections, useAcademicYears } from '../../hooks/useAcademics'
import { useStudentReportCard, useGenerateReportCard } from '../../hooks/useExams'
import { examsService } from '../../services/api/examsApi'
import { academicsService, type Student } from '../../services/api/academicsApi'
import { ReportCardPreview, BulkReportCardModal } from '../../components/admin/exams'
import { toast } from 'sonner'
import { apiErrorMessage } from '../../lib/apiError'
import { ReportCardFormatSelect } from '../../components/compliance/ReportCardFormatSelect'
import type { ReportCardBoard, ReportCardLanguage } from '../../services/api/complianceApi'
import { useQuery } from '@tanstack/react-query'

export const Route = createFileRoute('/admin/report-cards')({
  component: ReportCardsPage,
})

function ReportCardsPage() {
  // Selection state
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState('')
  const [selectedGradeId, setSelectedGradeId] = useState('')
  const [selectedSectionId, setSelectedSectionId] = useState('')
  // The report card is for the whole academic year: every exam type of the class is included, and a type can be left out
  const [leftOut, setLeftOut] = useState<Set<string>>(new Set())
  const [selectedStudentId, setSelectedStudentId] = useState('')

  // Modal state
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [format, setFormat] = useState<{ board: ReportCardBoard | ''; language: ReportCardLanguage | '' }>({
    board: '',
    language: '',
  })

  // Data queries
  const { data: academicYearsData } = useAcademicYears()
  const academicYears = useMemo(() => {
    if (!academicYearsData) return []
    return Array.isArray(academicYearsData)
      ? academicYearsData
      : (academicYearsData as { results?: Array<{ id: string; name: string; is_current?: boolean }> }).results || []
  }, [academicYearsData])

  const { data: gradesData } = useGrades(
    selectedAcademicYearId ? { academic_year: selectedAcademicYearId } : undefined
  )
  const grades = useMemo(() => {
    if (!gradesData) return []
    return Array.isArray(gradesData)
      ? gradesData
      : (gradesData as { results?: Array<{ id: string; name: string; student_count?: number; section_count?: number }> }).results || []
  }, [gradesData])

  const { data: sectionsData } = useSections(
    selectedGradeId ? { grade: selectedGradeId } : undefined
  )
  const sections = useMemo(() => {
    if (!sectionsData) return []
    return Array.isArray(sectionsData)
      ? sectionsData
      : (sectionsData as { results?: Array<{ id: string; name: string; full_name?: string; student_count?: number }> }).results || []
  }, [sectionsData])

  // A report card is built per EXAM TYPE (Unit Test, Half-Yearly...), from every exam of that type that applies to the
  // section: its own, its class's and school-wide ones. Published or not: the office may prepare cards before results go out.
  const { data: examTypesData, isError: examTypesError } = useQuery({
    queryKey: ['reportCardExamTypes', selectedSectionId, selectedAcademicYearId],
    queryFn: () => examsService.getReportCardExamTypes(selectedSectionId, selectedAcademicYearId || undefined),
    enabled: !!selectedSectionId,
  })
  const examTypes = useMemo(() => examTypesData ?? [], [examTypesData])
  const includedTypeIds = useMemo(() => examTypes.filter((t) => !leftOut.has(t.id)).map((t) => t.id), [examTypes, leftOut])
  const toggleType = (id: string) =>
    setLeftOut((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {next.delete(id)} else {next.add(id)}
      return next
    })

  // Fetch students when section is selected
  const { data: studentsData, isLoading: studentsLoading } = useQuery({
    queryKey: ['sectionStudents', selectedSectionId],
    queryFn: () => academicsService.getStudentsBySection(selectedSectionId),
    enabled: !!selectedSectionId,
  })
  const students = studentsData || []

  // Report card data
  const { data: reportCard, isLoading: reportCardLoading } = useStudentReportCard(
    selectedStudentId,
    selectedAcademicYearId
  )

  // Generate report card mutation
  const generateReportCardMutation = useGenerateReportCard()

  // Auto-select current academic year
  useMemo(() => {
    if (academicYears.length > 0 && !selectedAcademicYearId) {
      const current = academicYears.find((ay) => ay.is_current)
      if (current) {
        setSelectedAcademicYearId(current.id)
      }
    }
  }, [academicYears, selectedAcademicYearId])

  // Handle grade change - reset dependent selections
  const handleGradeChange = (gradeId: string) => {
    setSelectedGradeId(gradeId)
    setSelectedSectionId('')
    setLeftOut(new Set())
    setSelectedStudentId('')
  }

  // Handle section change - reset dependent selections
  const handleSectionChange = (sectionId: string) => {
    setSelectedSectionId(sectionId)
    setLeftOut(new Set())
    setSelectedStudentId('')
  }

  // Get selected student name
  const selectedStudent = students.find((s: Student) => s.id === selectedStudentId)
  const selectedSection = sections.find((s) => s.id === selectedSectionId)
  // One card per student per academic year: the year's name is the card's "term", so generating again updates it
  const cardTerm = academicYears.find((y) => y.id === selectedAcademicYearId)?.name || 'Report Card'

  // Handle download PDF
  const handleDownloadPdf = async () => {
    if (!selectedStudentId || !selectedAcademicYearId) {
      toast.error('Please select a student first')
      return
    }
    if (includedTypeIds.length === 0) {
      toast.error('Choose at least one exam type first')
      return
    }

    try {
      const blob = await generateReportCardMutation.mutateAsync({
        studentId: selectedStudentId,
        academicYearId: selectedAcademicYearId,
        examTypeIds: includedTypeIds,
        term: cardTerm,
        board: format.board || undefined,
        language: format.language || undefined,
      })

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ReportCard_${selectedStudent?.first_name || 'Student'}_${selectedStudent?.last_name || ''}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      toast.success('Report card downloaded successfully')
    } catch (error) {
      toast.error(await apiErrorMessage(error, 'Failed to download report card'))
      console.error(error)
    }
  }

  // Stats calculations
  // School-wide figures for the selected academic year, aggregated from the grades list
  // (each grade carries its student/section counts), not from the one selected section.
  const gradesLoaded = !!selectedAcademicYearId && gradesData !== undefined
  const totalStudents = grades.reduce((sum, g) => sum + (g.student_count ?? 0), 0)
  const totalClasses = grades.reduce((sum, g) => sum + (g.section_count ?? 0), 0)
  const publishedExams = examTypes.reduce((sum, t) => sum + t.published, 0)

  return (
    <AdminLayout width="wide">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Report Cards</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Generate and download student report cards
            </p>
          </div>
          {selectedSectionId && includedTypeIds.length > 0 && (
            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Users className="w-4 h-4" />
              Bulk Generate
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Students</p>
                <p className="text-xl font-semibold" data-testid="stat-total-students">{gradesLoaded ? totalStudents : '-'}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Published Exams</p>
                <p className="text-xl font-semibold">{publishedExams}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Classes</p>
                <p className="text-xl font-semibold" data-testid="stat-active-classes">{gradesLoaded ? totalClasses : '-'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h2 className="text-lg font-semibold mb-4">Select Student</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* Academic Year */}
            <div>
              <label htmlFor="rc-year" className="block text-sm font-medium text-muted-foreground mb-1">
                Academic Year
              </label>
              <select
                id="rc-year" value={selectedAcademicYearId}
                onChange={(e) => setSelectedAcademicYearId(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Year</option>
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name} {ay.is_current && '(Current)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Grade/Class */}
            <div>
              <label htmlFor="rc-grade" className="block text-sm font-medium text-muted-foreground mb-1">
                Class/Grade
              </label>
              <select
                id="rc-grade" value={selectedGradeId}
                onChange={(e) => handleGradeChange(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Class</option>
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Section */}
            <div>
              <label htmlFor="rc-section" className="block text-sm font-medium text-muted-foreground mb-1">
                Section
              </label>
              <select
                id="rc-section" value={selectedSectionId}
                onChange={(e) => handleSectionChange(e.target.value)}
                disabled={!selectedGradeId}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              >
                <option value="">Select Section</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name || section.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Exams included: the card covers the whole academic year */}
            <fieldset>
              <legend className="block text-sm font-medium text-muted-foreground mb-1">Exams in the report card</legend>
              {!selectedSectionId && <p className="text-xs text-muted-foreground">Choose a class and section first.</p>}
              <div className="space-y-1">
                {examTypes.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={!leftOut.has(t.id)} onChange={() => toggleType(t.id)} />
                    {t.name} ({t.published}/{t.exams} published)
                  </label>
                ))}
              </div>
              {selectedSectionId && examTypes.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  One report card for {cardTerm}. It grows as each exam is added: download it again after new marks.
                </p>
              )}
              {selectedSectionId && examTypesError && (
                <p role="alert" className="mt-1 text-xs text-destructive">Could not load the exam types. Please try again.</p>
              )}
              {selectedSectionId && !examTypesError && examTypesData && examTypes.length === 0 && (
                <p className="mt-1 text-xs text-muted-foreground">No exams have been set up for this class yet. Create them under Exams first.</p>
              )}
            </fieldset>

            {/* Student */}
            <div>
              <label htmlFor="rc-student" className="block text-sm font-medium text-muted-foreground mb-1">
                Student
              </label>
              <select
                id="rc-student" value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={!selectedSectionId || studentsLoading}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              >
                <option value="">Select Student</option>
                {students.map((student: Student) => (
                  <option key={student.id} value={student.id}>
                    {student.roll_number ? `${student.roll_number} - ` : ''}{student.first_name} {student.last_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Report Card Preview */}
        {selectedStudentId && selectedAcademicYearId && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            {/* Preview Header */}
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">
                  Report Card: {selectedStudent?.first_name} {selectedStudent?.last_name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <ReportCardFormatSelect board={format.board} language={format.language} onChange={setFormat} />
                <button
                  onClick={handleDownloadPdf}
                  disabled={generateReportCardMutation.isPending || includedTypeIds.length === 0}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
                >
                  {generateReportCardMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Download PDF
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
                <button
                  onClick={() => setShowPreviewModal(true)}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  Generate Report
                </button>
              </div>
            </div>

            {/* Report Card Content */}
            <div className="p-6">
              {reportCardLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : reportCard ? (
                <div className="space-y-6">
                  {/* Student Info Header */}
                  <div className="text-center border-b-2 border-primary pb-4">
                    <h2 className="text-xl font-bold text-primary">REPORT CARD</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Academic Year: {reportCard.academic_year}
                    </p>
                  </div>

                  {/* Student Details */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
                    <div>
                      <span className="text-sm text-muted-foreground">Student Name:</span>
                      <p className="font-semibold">{reportCard.student_name}</p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Roll Number:</span>
                      <p className="font-semibold">{reportCard.roll_number}</p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Class:</span>
                      <p className="font-semibold">{reportCard.class_name}</p>
                    </div>
                  </div>

                  {/* Results Table */}
                  {reportCard.results && reportCard.results.map((examResult, examIndex) => (
                    <div key={examIndex} className="border border-border rounded-lg overflow-hidden">
                      <div className="p-4 bg-primary/10 border-b border-border">
                        <h4 className="font-semibold">{examResult.exam_type}</h4>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/30">
                            <tr>
                              <th className="px-4 py-2 text-left font-semibold">Subject</th>
                              <th className="px-4 py-2 text-center font-semibold">Max Marks</th>
                              <th className="px-4 py-2 text-center font-semibold">Marks Obtained</th>
                              <th className="px-4 py-2 text-center font-semibold">Percentage</th>
                              <th className="px-4 py-2 text-center font-semibold">Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {examResult.subjects.map((subject, subIndex) => (
                              <tr key={subIndex}>
                                <td className="px-4 py-2">{subject.subject_name}</td>
                                <td className="px-4 py-2 text-center">{subject.max_marks}</td>
                                <td className="px-4 py-2 text-center font-medium">
                                  {subject.marks_obtained ?? 'AB'}
                                </td>
                                <td className="px-4 py-2 text-center">
                                  {subject.percentage != null ? `${subject.percentage.toFixed(1)}%` : '-'}
                                </td>
                                <td className="px-4 py-2 text-center font-semibold">
                                  {subject.grade || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="bg-muted/30 border-t-2 border-border">
                            <tr>
                              <td colSpan={3} className="px-4 py-2 font-semibold text-right">
                                Total Percentage:
                              </td>
                              <td colSpan={2} className="px-4 py-2 text-center font-bold text-primary">
                                {examResult.total_percentage.toFixed(1)}%
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  ))}

                  {/* Overall Performance */}
                  <div className="p-6 bg-gradient-to-r from-primary/10 to-purple-500/10 rounded-lg border border-primary/20">
                    <h4 className="text-lg font-semibold mb-4">Overall Performance</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm text-muted-foreground">Overall Percentage:</span>
                        <p className="text-2xl font-bold text-primary">
                          {reportCard.overall_percentage.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">Overall Grade:</span>
                        <p className="text-2xl font-bold">
                          {reportCard.overall_grade || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Signature Section */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-border">
                    <div className="text-center">
                      <div className="border-t border-foreground pt-2 mt-8">
                        <p className="text-sm font-medium">Class Teacher</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="border-t border-foreground pt-2 mt-8">
                        <p className="text-sm font-medium">Principal</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="border-t border-foreground pt-2 mt-8">
                        <p className="text-sm font-medium">Parent/Guardian</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No report card data available for this student
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Make sure exams are published and marks are entered
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!selectedStudentId && (
          <div className="bg-white rounded-lg border border-border p-12">
            <div className="text-center">
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Select a Student
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Choose a class, section, and student from the filters above to view and generate report cards.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Report Card Preview Modal */}
      {showPreviewModal && selectedStudentId && (
        <ReportCardPreview
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          studentId={selectedStudentId}
          studentName={`${selectedStudent?.first_name || ''} ${selectedStudent?.last_name || ''}`}
          academicYearId={selectedAcademicYearId}
          examTypeIds={includedTypeIds}
          term={cardTerm}
        />
      )}

      {/* Bulk Generate Modal */}
      {showBulkModal && selectedSectionId && includedTypeIds.length > 0 && (
        <BulkReportCardModal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          sectionId={selectedSectionId}
          className={selectedSection?.full_name || selectedSection?.name || 'Selected Class'}
          academicYearId={selectedAcademicYearId}
          examTypeIds={includedTypeIds}
          term={cardTerm}
          totalStudents={totalStudents}
        />
      )}
    </AdminLayout>
  )
}
