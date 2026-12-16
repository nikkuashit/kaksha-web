/**
 * Admin Certificate Request Detail
 *
 * View request details and approve/reject
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import {
  useCertificateRequest,
  useApproveRequest,
  useRejectRequest,
} from '../../../hooks/useCertificates'
import { CertificateStatusBadge } from '../../../components/certificates'
import {
  ArrowLeft,
  User,
  FileText,
  Calendar,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'

import { useConfirm } from '@/components/ui/confirm-dialog'
import { ErrorState } from '@/components/ui/error-state'

export const Route = createFileRoute('/admin/certificates/request/$requestId')({
  component: CertificateRequestDetail,
})

function CertificateRequestDetail() {
  const { requestId } = Route.useParams()
  const navigate = useNavigate()
  const { data: request, isLoading, isError, refetch } = useCertificateRequest(requestId)
  const { confirm, dialog: confirmDialog } = useConfirm()
  const approveMutation = useApproveRequest()
  const rejectMutation = useRejectRequest()

  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [issueNow, setIssueNow] = useState(true)

  const handleApprove = async () => {
    if (!request) return

    const approved = await confirm({
      title: `Approve certificate request for ${request.student_name}?`,
      description: issueNow
        ? `A ${request.certificate_type_display} will be issued to ${request.student_name} immediately. This cannot be undone.`
        : `The request will be approved but the certificate will not be issued yet. You can issue it later.`,
      confirmLabel: issueNow ? 'Approve and issue' : 'Approve',
    })
    if (!approved) {
      return
    }

    try {
      await approveMutation.mutateAsync({
        id: requestId,
        data: { issue_now: issueNow },
      })
      toast.success('Request approved successfully')
      if (issueNow) {
        toast.success('Certificate has been issued')
      }
    } catch (error) {
      toast.error('Failed to approve request')
      console.error('Approve error:', error)
    }
  }

  const handleReject = async () => {
    if (!request) return

    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }

    try {
      await rejectMutation.mutateAsync({
        id: requestId,
        data: { reason: rejectionReason.trim() },
      })
      toast.success('Request rejected')
      setShowRejectForm(false)
      setRejectionReason('')
    } catch (error) {
      toast.error('Failed to reject request')
      console.error('Reject error:', error)
    }
  }

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    )
  }

  if (isError) {
    return (
      <AdminLayout>
        <ErrorState
          title="Could not load this request"
          description="Please check your connection and try again."
          onRetry={() => refetch()}
        />
      </AdminLayout>
    )
  }

  if (!request) {
    return (
      <AdminLayout>
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg border border-border p-12 text-center">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Request Not Found</h3>
            <button
              onClick={() => navigate({ to: '/admin/certificates/requests' })}
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Back to Requests
            </button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const isPending = request.status === 'pending'
  const canApprove = isPending

  return (
    <AdminLayout>
      {confirmDialog}
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate({ to: '/admin/certificates/requests' })}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Requests
        </button>

        {/* Header */}
        <div className="bg-white rounded-lg border border-border p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">Certificate Request</h1>
              <CertificateStatusBadge status={request.status} />
            </div>
            <FileText className="w-8 h-8 text-primary" />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Student</h3>
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">{request.student_name}</p>
                    <p className="text-sm text-muted-foreground">
                      Admission: {request.student_admission_number}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Certificate Type</h3>
                <p className="font-medium text-foreground">{request.certificate_type_display}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Requested By</h3>
                <p className="font-medium text-foreground">{request.requested_by_name || 'N/A'}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Requested Date</h3>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  <p className="font-medium text-foreground">
                    {format(new Date(request.requested_at), 'MMMM dd, yyyy hh:mm a')}
                  </p>
                </div>
              </div>

              {request.approved_at && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">Approved By</h3>
                  <p className="font-medium text-foreground">{request.approved_by_name || 'N/A'}</p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(request.approved_at), 'MMMM dd, yyyy hh:mm a')}
                  </p>
                </div>
              )}

              {request.certificate_number && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">Certificate Number</h3>
                  <p className="font-medium text-foreground">{request.certificate_number}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Purpose</h3>
            <p className="text-foreground">{request.purpose}</p>
          </div>

          {request.rejection_reason && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="text-sm font-semibold text-red-800 mb-1">Rejection Reason</h3>
              <p className="text-sm text-red-700">{request.rejection_reason}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        {canApprove && (
          <div className="bg-white rounded-lg border border-border p-6">
            <h2 className="text-lg font-bold text-foreground mb-4">Actions</h2>

            {showRejectForm ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows={4}
                    placeholder="Explain why this request is being rejected..."
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleReject}
                    disabled={rejectMutation.isPending || !rejectionReason.trim()}
                    className="flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {rejectMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Rejecting...
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5" />
                        Confirm Rejection
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setShowRejectForm(false)
                      setRejectionReason('')
                    }}
                    className="px-6 py-2.5 border border-border rounded-lg hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={issueNow}
                      onChange={(e) => setIssueNow(e.target.checked)}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-2 focus:ring-primary/50"
                    />
                    <span className="text-sm text-foreground">
                      Issue certificate immediately after approval
                    </span>
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleApprove}
                    disabled={approveMutation.isPending}
                    className="flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {approveMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Approving...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        Approve Request
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowRejectForm(true)}
                    className="flex items-center gap-2 px-6 py-2.5 border border-red-200 text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject Request
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
