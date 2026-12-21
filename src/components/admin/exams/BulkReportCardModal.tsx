/**
 * Bulk Report Card Modal Component
 * Generate report cards for an entire class as one combined, print-ready PDF.
 */

import { useState } from 'react'
import { X, FileText, Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { apiErrorMessage } from '../../../lib/apiError'
import { useBulkGenerateReportCards } from '../../../hooks/useExams'
import { ReportCardFormatSelect } from '../../compliance/ReportCardFormatSelect'
import type { ReportCardBoard, ReportCardLanguage } from '../../../services/api/complianceApi'
import { NO_WATERMARK, watermarkPayload, type WatermarkValue } from '../../../lib/watermark'
import { WatermarkOption } from '../../ui/WatermarkOption'

interface BulkReportCardModalProps {
  isOpen: boolean
  onClose: () => void
  sectionId: string
  className: string
  academicYearId: string
  /** Every exam type to include: the card covers the whole academic year. */
  examTypeIds: string[]
  term: string
  totalStudents: number
}

export function BulkReportCardModal({
  isOpen,
  onClose,
  sectionId,
  className,
  academicYearId,
  examTypeIds,
  term,
  totalStudents,
}: BulkReportCardModalProps) {
  const bulkGenerateMutation = useBulkGenerateReportCards()
  const [format, setFormat] = useState<{ board: ReportCardBoard | ''; language: ReportCardLanguage | '' }>({
    board: '',
    language: '',
  })
  const [watermark, setWatermark] = useState<WatermarkValue>(NO_WATERMARK)

  const handleGenerate = async () => {
    try {
      const blob = await bulkGenerateMutation.mutateAsync({
        sectionId,
        academicYearId,
        examTypeIds,
        term,
        board: format.board || undefined,
        language: format.language || undefined,
        watermark: watermarkPayload(watermark),
      })

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ReportCards_${className.replace(/\s+/g, '_')}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      toast.success(`Report cards for ${className} generated successfully`)
      onClose()
    } catch (error) {
      toast.error(await apiErrorMessage(error, 'Failed to generate report cards'))
      console.error(error)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Generate Report Cards</h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Class Info */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-3 mb-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <h3 className="font-medium text-blue-900">{className}</h3>
            </div>
            <div className="space-y-1 text-sm text-blue-700">
              <div className="flex justify-between">
                <span>Total Students:</span>
                <span className="font-medium">{totalStudents}</span>
              </div>
              <div className="flex justify-between">
                <span>Output:</span>
                <span className="font-medium">One combined PDF ({totalStudents} pages)</span>
              </div>
            </div>
          </div>

          <ReportCardFormatSelect board={format.board} language={format.language} onChange={setFormat} />
          <WatermarkOption value={watermark} onChange={setWatermark} disabled={bulkGenerateMutation.isPending} />

          {/* Info Notice */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <svg
                  className="w-5 h-5 text-amber-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h4 className="font-medium text-amber-900 mb-1">Processing Time</h4>
                <p className="text-sm text-amber-700">
                  Generation may take a few moments for large classes. Please wait for the download
                  to complete.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-muted/30">
          <button
            onClick={onClose}
            disabled={bulkGenerateMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            disabled={bulkGenerateMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
          >
            {bulkGenerateMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Generate {totalStudents} Report Cards
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
