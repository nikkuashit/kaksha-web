/**
 * Result Publish Modal Component
 * Modal for publishing exam results with optional parent notification
 */

import { useState } from 'react'
import { X, Send, CheckCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { usePublishResults } from '../../../hooks/useExams'

interface ResultPublishModalProps {
  isOpen: boolean
  onClose: () => void
  examId: string
  examName: string
  totalStudents: number
  marksEntered: number
}

export function ResultPublishModal({
  isOpen,
  onClose,
  examId,
  examName,
  totalStudents,
  marksEntered,
}: ResultPublishModalProps) {
  const [notifyParents, setNotifyParents] = useState(true)
  const publishMutation = usePublishResults()

  const isComplete = marksEntered === totalStudents
  const pendingCount = totalStudents - marksEntered

  const handlePublish = async () => {
    try {
      const result = await publishMutation.mutateAsync({ examId, notifyParents })
      toast.success(result.message || 'Results published successfully')
      if (result.notifications_sent) {
        toast.info(`${result.notifications_sent} parent notifications sent`)
      }
      onClose()
    } catch (error) {
      toast.error('Failed to publish results')
      console.error(error)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Publish Results</h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Exam Info */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-medium text-blue-900 mb-2">{examName}</h3>
            <div className="space-y-1 text-sm text-blue-700">
              <div className="flex justify-between">
                <span>Total Students:</span>
                <span className="font-medium">{totalStudents}</span>
              </div>
              <div className="flex justify-between">
                <span>Marks Entered:</span>
                <span className="font-medium">{marksEntered}</span>
              </div>
              <div className="flex justify-between">
                <span>Pending:</span>
                <span className={`font-medium ${pendingCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {pendingCount}
                </span>
              </div>
            </div>
          </div>

          {/* Warning if incomplete */}
          {!isComplete && (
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
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-amber-900 mb-1">Incomplete Marks Entry</h4>
                  <p className="text-sm text-amber-700">
                    {pendingCount} student{pendingCount !== 1 ? 's' : ''} still pending. Publishing
                    now will make current results visible to parents.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Completion indicator */}
          {isComplete && (
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <h4 className="font-medium text-green-900">All Marks Entered</h4>
                  <p className="text-sm text-green-700">
                    Results are ready to be published
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Notify Parents Toggle */}
          <div className="p-4 bg-muted/30 rounded-lg border border-border">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyParents}
                onChange={(e) => setNotifyParents(e.target.checked)}
                className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary/20"
              />
              <div className="flex-1">
                <div className="font-medium text-foreground flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  Notify Parents
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Send email/SMS notifications to parents about published results
                </p>
              </div>
            </label>
          </div>

          {/* Confirmation Message */}
          <div className="text-sm text-muted-foreground">
            <p>
              Publishing will make results visible to students and parents. This action cannot be
              undone.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-muted/30">
          <button
            onClick={onClose}
            disabled={publishMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handlePublish}
            disabled={publishMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
          >
            {publishMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Publish Results
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
