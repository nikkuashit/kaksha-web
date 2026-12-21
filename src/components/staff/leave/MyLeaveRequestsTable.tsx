/**
 * MyLeaveRequestsTable - Table showing staff's leave request history
 * Displays status, dates, and actions for each request
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { Eye, Send, Trash2, XCircle, FileText, Calendar } from 'lucide-react'
import { useMyLeaveRequests, useLeaveRequest, useSubmitLeaveRequest, useCancelLeaveRequest, useDeleteLeaveRequest, formatLeaveDate } from '@/hooks/useLeave'
import { Badge } from '@/components/ui/badge'
import { useConfirm } from '@/components/ui/confirm-dialog'
import type { LeaveRequestStatus } from '@/types/hr.types'

interface MyLeaveRequestsTableProps {
  year?: number
  statusFilter?: LeaveRequestStatus | ''
}

const STATUS_CONFIG: Record<LeaveRequestStatus, {
  label: string
  variant: 'default' | 'secondary' | 'destructive' | 'outline'
  className?: string
}> = {
  draft: { label: 'Draft', variant: 'outline' },
  pending: { label: 'Pending Approval', variant: 'default', className: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100' },
  approved: { label: 'Approved', variant: 'default', className: 'bg-green-100 text-green-700 hover:bg-green-100' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  cancelled: { label: 'Cancelled', variant: 'secondary' },
  partially_approved: { label: 'Partially Approved', variant: 'default', className: 'bg-blue-100 text-blue-700 hover:bg-blue-100' },
}

export function MyLeaveRequestsTable({ year, statusFilter }: MyLeaveRequestsTableProps) {
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const { data: requests = [], isLoading } = useMyLeaveRequests({
    year,
    status: statusFilter || undefined,
  })

  const submitMutation = useSubmitLeaveRequest()
  const cancelMutation = useCancelLeaveRequest()
  const deleteMutation = useDeleteLeaveRequest()
  const { confirm, dialog: confirmDialog } = useConfirm()

  const handleSubmit = async (id: string) => {
    try {
      await submitMutation.mutateAsync(id)
    } catch (error) {
      console.error('Failed to submit request:', error)
    }
  }

  const handleCancel = async (id: string) => {
    if (await confirm({
      title: 'Cancel this leave request?',
      description: 'The request will be withdrawn and your approver will no longer see it. You can apply again later.',
      confirmLabel: 'Cancel request',
      cancelLabel: 'Keep request',
      destructive: true,
    })) {
      try {
        await cancelMutation.mutateAsync(id)
      } catch (error) {
        console.error('Failed to cancel request:', error)
      }
    }
  }

  const handleDelete = async (id: string) => {
    if (await confirm({
      title: 'Delete this draft?',
      description: 'The draft leave request will be permanently deleted. This cannot be undone.',
      confirmLabel: 'Delete draft',
      destructive: true,
    })) {
      try {
        await deleteMutation.mutateAsync(id)
      } catch (error) {
        console.error('Failed to delete draft:', error)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-border">
        <div className="p-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse flex gap-4">
              <div className="h-12 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-border">
        <div className="p-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground mb-2">No leave requests found</p>
          <p className="text-sm text-muted-foreground">
            {statusFilter ? `No ${statusFilter} requests` : 'Create your first leave request to get started'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden">
      {confirmDialog}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-foreground">Leave Type</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-foreground">Duration</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-foreground">Days</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-foreground">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-foreground">Current Approver</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {requests.map((request) => {
              const statusConfig = STATUS_CONFIG[request.status]
              const isProcessing =
                (submitMutation.isPending || cancelMutation.isPending || deleteMutation.isPending)

              return (
                <tr key={request.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: request.leave_type_color }}
                      />
                      <span className="font-medium">{request.leave_type_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        <span>{formatLeaveDate(request.start_date)}</span>
                      </div>
                      {request.start_date !== request.end_date && (
                        <p className="text-muted-foreground text-xs">
                          to {formatLeaveDate(request.end_date)}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-semibold">{request.total_days}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusConfig.variant} className={statusConfig.className}>
                      {statusConfig.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm">{request.current_approver_name || '-'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setSelectedRequestId(request.id)}
                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {request.status === 'draft' && (
                        <>
                          <button
                            onClick={() => handleSubmit(request.id)}
                            disabled={isProcessing}
                            className="p-2 hover:bg-green-100 text-green-600 rounded-lg transition-colors disabled:opacity-50"
                            title="Submit for approval"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(request.id)}
                            disabled={isProcessing}
                            className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                            title="Delete draft"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}

                      {request.status === 'pending' && (
                        <button
                          onClick={() => handleCancel(request.id)}
                          disabled={isProcessing}
                          className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                          title="Cancel request"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Detail Modal - would be implemented separately */}
      {selectedRequestId && (
        <LeaveRequestDetailModal
          requestId={selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
        />
      )}
    </div>
  )
}

// Simple detail modal component
function LeaveRequestDetailModal({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const { data: request, isLoading } = useLeaveRequest(requestId)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90dvh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold">Leave Request Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90dvh-140px)]">
          {isLoading ? (
            <div className="space-y-4">
              <div className="animate-pulse h-4 bg-muted rounded w-3/4" />
              <div className="animate-pulse h-4 bg-muted rounded w-1/2" />
            </div>
          ) : request ? (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Leave Type</p>
                <p className="font-medium">{request.leave_type_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-medium">
                  {formatLeaveDate(request.start_date)} to {formatLeaveDate(request.end_date)} ({request.total_days} days)
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Reason</p>
                <p>{request.reason}</p>
              </div>
              {request.contact_during_leave && (
                <div>
                  <p className="text-sm text-muted-foreground">Contact During Leave</p>
                  <p>{request.contact_during_leave}</p>
                </div>
              )}
              {request.approvals && request.approvals.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Approval Chain</p>
                  <div className="space-y-2">
                    {request.approvals.map((approval) => (
                      <div key={approval.id} className="flex items-center gap-2 text-sm">
                        <Badge variant={
                          approval.status === 'approved' ? 'default' :
                          approval.status === 'rejected' ? 'destructive' :
                          approval.status === 'pending' ? 'outline' : 'secondary'
                        }>
                          {approval.status}
                        </Badge>
                        <span>{approval.approver_name}</span>
                        {approval.acted_at && (
                          <span className="text-muted-foreground">
                            on {new Date(approval.acted_at).toLocaleDateString(intlLocale())}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p>Request not found</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
