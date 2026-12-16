/**
 * Report Card Download Component
 * Download PDF button for student report cards
 */

import { Download, FileText, Loader2, Eye } from 'lucide-react'
import { useState } from 'react'
import { ReportCardPreview } from '../admin/exams/ReportCardPreview'

interface ReportCardDownloadProps {
  studentId: string
  studentName: string
  academicYearId: string
  variant?: 'button' | 'card'
  showPreview?: boolean
}

export function ReportCardDownload({
  studentId,
  studentName,
  academicYearId,
  variant = 'button',
  showPreview = true,
}: ReportCardDownloadProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Downloading a PDF requires picking a specific exam/term (the backend
  // generates one report card per exam type), which this parent-facing
  // component doesn't have a picker for yet. Route both "Download" and
  // "Preview" here to the same preview modal, where the PDF button is
  // safely disabled until an exam is selected, instead of firing a
  // guaranteed-to-fail request.
  if (variant === 'card') {
    return (
      <>
        <div className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow">
          <div className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Download Report Card</h3>
                <p className="text-sm text-muted-foreground">
                  Get PDF copy of {studentName}&apos;s report card
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {showPreview && (
                <button
                  onClick={() => setIsPreviewOpen(true)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  Preview
                </button>
              )}
              <button
                onClick={() => setIsPreviewOpen(true)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>

        {showPreview && (
          <ReportCardPreview
            isOpen={isPreviewOpen}
            onClose={() => setIsPreviewOpen(false)}
            studentId={studentId}
            studentName={studentName}
            academicYearId={academicYearId}
          />
        )}
      </>
    )
  }

  // Button variant
  return (
    <>
      <button
        onClick={() => setIsPreviewOpen(true)}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        Download Report Card
      </button>
      <ReportCardPreview
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        studentId={studentId}
        studentName={studentName}
        academicYearId={academicYearId}
      />
    </>
  )
}
