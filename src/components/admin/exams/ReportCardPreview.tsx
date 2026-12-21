/**
 * Report Card Preview Component
 * Preview student report card before printing/downloading
 */

import { X, Download, Printer, Loader2 } from 'lucide-react'
import { useStudentReportCard, useGenerateReportCard } from '../../../hooks/useExams'
import { toast } from 'sonner'

interface ReportCardPreviewProps {
  isOpen: boolean
  onClose: () => void
  studentId: string
  studentName: string
  academicYearId: string
  /**
   * Exam types + term (the academic year) to generate the downloadable PDF for. Optional because
   * this preview is also used from contexts (e.g. parent dashboard) that
   * don't pick them - the download button is disabled when they aren't
   * provided rather than guessing.
   */
  examTypeIds?: string[]
  term?: string
}

export function ReportCardPreview({
  isOpen,
  onClose,
  studentId,
  studentName,
  academicYearId,
  examTypeIds,
  term,
}: ReportCardPreviewProps) {
  const { data: reportCard, isLoading } = useStudentReportCard(studentId, academicYearId)
  const generatePdfMutation = useGenerateReportCard()

  const handleDownloadPdf = async () => {
    if (!examTypeIds?.length || !term) {
      toast.error('Choose at least one exam type to generate a downloadable PDF')
      return
    }
    try {
      const blob = await generatePdfMutation.mutateAsync({
        studentId,
        academicYearId,
        examTypeIds,
        term,
      })

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ReportCard_${studentName.replace(/\s+/g, '_')}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      toast.success('Report card downloaded successfully')
    } catch (error) {
      toast.error('Failed to download report card')
      console.error(error)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-white z-10">
          <h2 className="text-xl font-semibold text-foreground">Report Card Preview</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={generatePdfMutation.isPending || !examTypeIds?.length || !term}
              title={!examTypeIds?.length || !term ? 'Choose at least one exam type to enable PDF download' : undefined}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
            >
              {generatePdfMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Download PDF
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground border border-border rounded-lg hover:text-foreground hover:border-foreground transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={onClose}
              className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : reportCard ? (
            <div className="space-y-6 print:space-y-4">
              {/* School Header */}
              <div className="text-center border-b-2 border-primary pb-4">
                <h1 className="text-2xl font-bold text-primary">REPORT CARD</h1>
                <p className="text-sm text-muted-foreground mt-2">
                  Academic Year: {reportCard.academic_year}
                </p>
              </div>

              {/* Student Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                <div>
                  <span className="text-sm text-muted-foreground">Student Name:</span>
                  <p className="font-semibold text-foreground">{reportCard.student_name}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Roll Number:</span>
                  <p className="font-semibold text-foreground">{reportCard.roll_number}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Class:</span>
                  <p className="font-semibold text-foreground">{reportCard.class_name}</p>
                </div>
              </div>

              {/* Exam Results */}
              {reportCard.results && reportCard.results.map((examResult, examIndex) => (
                <div key={examIndex} className="border border-border rounded-lg overflow-hidden">
                  <div className="p-4 bg-primary/10 border-b border-border">
                    <h3 className="font-semibold text-foreground">{examResult.exam_type}</h3>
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
                              {subject.percentage ? `${subject.percentage.toFixed(1)}%` : '-'}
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
                <h3 className="text-lg font-semibold text-foreground mb-4">Overall Performance</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-muted-foreground">Overall Percentage:</span>
                    <p className="text-2xl font-bold text-primary">
                      {reportCard.overall_percentage.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">Overall Grade:</span>
                    <p className="text-2xl font-bold text-foreground">
                      {reportCard.overall_grade || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Signature Section */}
              <div className="grid grid-cols-3 gap-8 pt-8 mt-8 border-t border-border print:mt-12">
                <div className="text-center">
                  <div className="border-t border-foreground pt-2">
                    <p className="text-sm font-medium">Class Teacher</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-foreground pt-2">
                    <p className="text-sm font-medium">Principal</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-foreground pt-2">
                    <p className="text-sm font-medium">Parent/Guardian</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No report card data available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
