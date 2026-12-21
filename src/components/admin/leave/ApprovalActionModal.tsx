/**
 * ApprovalActionModal - Modal for approving or rejecting leave requests
 * Allows managers to add comments when processing leave requests
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { CheckCircle2, XCircle, MessageSquare, Loader2 } from 'lucide-react'
import { useProcessLeaveApproval } from '@/hooks/useLeave'
import { Button } from '@/components/ui/button'
import type { LeaveRequestDetail } from '@/types/hr.types'

interface ApprovalActionModalProps {
  isOpen: boolean
  onClose: () => void
  request: LeaveRequestDetail | null
  onSuccess?: () => void
}

export function ApprovalActionModal({ isOpen, onClose, request, onSuccess }: ApprovalActionModalProps) {
  const [action, setAction] = useState<'approve' | 'reject' | null>(null)
  const [comments, setComments] = useState('')

  const processMutation = useProcessLeaveApproval()

  if (!isOpen || !request) return null

  const handleSubmit = async () => {
    if (!action) return

    try {
      await processMutation.mutateAsync({
        id: request.id,
        data: {
          action,
          comments: comments.trim() || undefined,
        },
      })

      setAction(null)
      setComments('')
      onSuccess?.()
      onClose()
    } catch (error) {
      console.error('Failed to process approval:', error)
    }
  }

  const handleClose = () => {
    setAction(null)
    setComments('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">
            Process Leave Request
          </h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <XCircle className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Request Summary */}
          <div className="p-4 bg-muted/50 rounded-lg space-y-2">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: request.leave_type_color }}
              />
              <p className="font-medium">{request.leave_type_name}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {request.employee_name} ({request.employee_code})
            </p>
            <p className="text-sm">
              {new Date(request.start_date).toLocaleDateString(intlLocale(), {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              to{' '}
              {new Date(request.end_date).toLocaleDateString(intlLocale(), {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
              <span className="font-medium ml-2">({request.total_days} days)</span>
            </p>
            {request.reason && (
              <div className="mt-2 pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground">Reason:</p>
                <p className="text-sm">{request.reason}</p>
              </div>
            )}
          </div>

          {/* Action Selection */}
          {!action ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">Choose an action:</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setAction('approve')}
                  className="flex items-center justify-center gap-2 p-4 border-2 border-green-200 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <span className="font-medium text-green-700">Approve</span>
                </button>
                <button
                  onClick={() => setAction('reject')}
                  className="flex items-center justify-center gap-2 p-4 border-2 border-red-200 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span className="font-medium text-red-700">Reject</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className={`p-3 rounded-lg flex items-center gap-2 ${
                action === 'approve' ? 'bg-green-50' : 'bg-red-50'
              }`}>
                {action === 'approve' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="font-medium text-green-700">Approving this request</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600" />
                    <span className="font-medium text-red-700">Rejecting this request</span>
                  </>
                )}
              </div>

              {/* Comments */}
              <div>
                <label htmlFor="comments" className="block text-sm font-medium mb-1.5">
                  Comments {action === 'reject' && <span className="text-red-600">(Recommended)</span>}
                </label>
                <div className="relative">
                  <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <textarea
                    id="comments"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={3}
                    className="w-full pl-10 pr-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder={
                      action === 'approve'
                        ? 'Add any comments (optional)...'
                        : 'Please explain the reason for rejection...'
                    }
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          {action ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setAction(null)
                  setComments('')
                }}
                disabled={processMutation.isPending}
              >
                Back
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={processMutation.isPending}
                className={
                  action === 'approve'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }
              >
                {processMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    {action === 'approve' ? 'Approve' : 'Reject'} Request
                  </>
                )}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
