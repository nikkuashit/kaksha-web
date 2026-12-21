/**
 * Admin ID Cards Page
 * Generate printable student ID cards (single or bulk per section)
 */

import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { CreditCard, Download, Eye, IdCard, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PdfPreviewModal } from '../../components/admin/PdfPreviewModal'
import { useGrades, useSections, useAcademicYears } from '../../hooks/useAcademics'
import { academicsService, type Student } from '../../services/api/academicsApi'
import { idCardsService } from '../../services/api/idCardsApi'
import { ReadyToPrintQueue } from '../../components/admin/id-cards/ReadyToPrintQueue'

export const Route = createFileRoute('/admin/id-cards')({
  component: IdCardsPage,
})

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

function IdCardsPage() {
  const [tab, setTab] = useState<'queue' | 'section'>('queue')
  const [selectedGradeId, setSelectedGradeId] = useState('')
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const [generatingStudentId, setGeneratingStudentId] = useState<string | null>(null)
  const [bulkGenerating, setBulkGenerating] = useState(false)

  // Preview modal state
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewTitle, setPreviewTitle] = useState('')
  const [previewFilename, setPreviewFilename] = useState('')
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  // ID cards are only meaningful for currently-enrolled students, so scope
  // the grade list to the current academic year rather than showing every
  // grade from every year (which duplicates "Class 5", "Class 6" etc. once
  // more than one academic year has grades).
  const { data: academicYearsData } = useAcademicYears({ is_current: true })
  const currentAcademicYearId = useMemo(() => {
    const years = Array.isArray(academicYearsData)
      ? academicYearsData
      : (academicYearsData as { results?: Array<{ id: string }> } | undefined)?.results || []
    return years[0]?.id
  }, [academicYearsData])

  const { data: gradesData } = useGrades(
    currentAcademicYearId ? { academic_year: currentAcademicYearId } : undefined
  )
  const grades = useMemo(() => {
    if (!gradesData) return []
    return Array.isArray(gradesData)
      ? gradesData
      : (gradesData as { results?: Array<{ id: string; name: string }> }).results || []
  }, [gradesData])

  const { data: sectionsData } = useSections(
    selectedGradeId ? { grade: selectedGradeId } : undefined
  )
  const sections = useMemo(() => {
    if (!sectionsData) return []
    return Array.isArray(sectionsData)
      ? sectionsData
      : (sectionsData as { results?: Array<{ id: string; name: string; full_name?: string }> }).results || []
  }, [sectionsData])

  const { data: studentsData, isLoading: studentsLoading } = useQuery({
    queryKey: ['sectionStudents', selectedSectionId],
    queryFn: () => academicsService.getStudentsBySection(selectedSectionId),
    enabled: !!selectedSectionId,
  })
  const students = studentsData || []
  const selectedSection = sections.find((s) => s.id === selectedSectionId)

  const handleGradeChange = (gradeId: string) => {
    setSelectedGradeId(gradeId)
    setSelectedSectionId('')
  }

  const handleDownloadSingle = async (student: Student) => {
    setGeneratingStudentId(student.id)
    try {
      const blob = await idCardsService.generateStudentIdCard(student.id)
      downloadBlob(blob, `IDCard_${student.first_name}_${student.last_name}.pdf`)
      toast.success('ID card downloaded successfully')
    } catch (error) {
      toast.error('Failed to generate ID card')
      console.error(error)
    } finally {
      setGeneratingStudentId(null)
    }
  }

  const handleDownloadBulk = async () => {
    if (!selectedSectionId) return
    setBulkGenerating(true)
    try {
      const blob = await idCardsService.generateBulkIdCards(selectedSectionId)
      const sectionLabel = selectedSection?.full_name || selectedSection?.name || 'Section'
      downloadBlob(blob, `IDCards_${sectionLabel.replace(/\s+/g, '_')}.pdf`)
      toast.success('ID cards downloaded successfully')
    } catch (error) {
      toast.error('Failed to generate ID cards')
      console.error(error)
    } finally {
      setBulkGenerating(false)
    }
  }

  const openPreview = async (
    title: string,
    filename: string,
    fetchBlob: () => Promise<Blob>
  ) => {
    setPreviewTitle(title)
    setPreviewFilename(filename)
    setPreviewBlob(null)
    setPreviewLoading(true)
    setPreviewOpen(true)
    try {
      const blob = await fetchBlob()
      setPreviewBlob(blob)
    } catch (error) {
      toast.error('Failed to generate preview')
      console.error(error)
      setPreviewOpen(false)
    } finally {
      setPreviewLoading(false)
    }
  }

  const handlePreviewSingle = (student: Student) => {
    openPreview(
      `ID Card - ${student.first_name} ${student.last_name}`,
      `IDCard_${student.first_name}_${student.last_name}.pdf`,
      () => idCardsService.generateStudentIdCard(student.id)
    )
  }

  const handlePreviewBulk = () => {
    if (!selectedSectionId) return
    const sectionLabel = selectedSection?.full_name || selectedSection?.name || 'Section'
    openPreview(
      `ID Cards - ${sectionLabel}`,
      `IDCards_${sectionLabel.replace(/\s+/g, '_')}.pdf`,
      () => idCardsService.generateBulkIdCards(selectedSectionId)
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">ID Cards</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Generate printable student ID cards, individually or for a whole section
            </p>
          </div>
          {tab === 'section' && selectedSectionId && students.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handlePreviewBulk}
                className="flex items-center gap-2 px-4 py-2 text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                <Eye className="w-4 h-4" />
                Preview All
              </button>
              <button
                onClick={handleDownloadBulk}
                disabled={bulkGenerating}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {bulkGenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CreditCard className="w-4 h-4" />
                )}
                Download All ({students.length})
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-2 border-b border-border" role="tablist">
          {([['queue', 'Ready to print'], ['section', 'By section']] as const).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
                tab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'queue' && <ReadyToPrintQueue />}

        {tab === 'section' && (
        <>
        {/* Filters */}
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Grade
              </label>
              <select
                value={selectedGradeId}
                onChange={(e) => handleGradeChange(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Grade</option>
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">
                Section
              </label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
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
          </div>
        </div>

        {/* Student list */}
        {selectedSectionId ? (
          studentsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : students.length > 0 ? (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Roll No</th>
                    <th className="px-4 py-3 text-left font-semibold">Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Admission No</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td className="px-4 py-3">{student.roll_number || 'N/A'}</td>
                      <td className="px-4 py-3">
                        {student.first_name} {student.last_name}
                      </td>
                      <td className="px-4 py-3">{student.admission_number}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handlePreviewSingle(student)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground border border-border rounded-lg hover:text-foreground hover:border-foreground transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            Preview
                          </button>
                          <button
                            onClick={() => handleDownloadSingle(student)}
                            disabled={generatingStudentId === student.id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
                          >
                            {generatingStudentId === student.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                            ID Card
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              No active students found in this section.
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <IdCard className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Select a grade and section
            </h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Choose a grade and section above to view students and generate their ID cards.
            </p>
          </div>
        )}
        </>
        )}
      </div>

      <PdfPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={previewTitle}
        blob={previewBlob}
        isLoading={previewLoading}
        downloadFilename={previewFilename}
      />
    </AdminLayout>
  )
}
