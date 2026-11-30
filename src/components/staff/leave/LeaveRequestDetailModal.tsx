/**
 * LeaveRequestDetailModal - Modal for viewing leave request details
 * Enhanced with ApprovalChain for visual workflow tracking
 */

import { RefreshCw, Send, XCircle, CheckCircle2, Clock, ChevronDown, FileText } from 'lucide-react'
import { BaseModal, StatusBadge, Button, ApprovalChain, mapApprovalToStep } from '../../shared'
import type { LeaveRequestDetail, LeaveRequestStatus } from '../../../types/hr.types'
import { formatLeaveDate, LEAVE_STATUS_CONFIG } from '../../../hooks/useStaffLeave'

interface LeaveRequestDetailModalProps {
  isOpen: boolean
  onClose: () => void
  request: LeaveRequestDetail | null
  isLoading: boolean
  onSubmit?: (requestId: string) => Promise<void>
  onCancel?: (requestId: string) => Promise<void>
  onDelete?: (requestId: string) => Promise<void>
}

const STATUS_ICONS: Record<LeaveRequestStatus, typeof Clock> = {
  draft: FileText,
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
  cancelled: XCircle,
  partially_approved: ChevronDown,
}

export function LeaveRequestDetailModal({
  isOpen,
  onClose,
  request,
  isLoading,
  onSubmit,
  onCancel,
  onDelete,
}: LeaveRequestDetailModalProps) {
  if (!isOpen) return null

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Leave Request Details"
      size="2xl"
    >
      {isLoading ? (
        <div className="p-8 text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Loading details...</p>
        </div>
      ) : request ? (
        <div className="space-y-6">
          {/* Status Banner */}
          <div className={`p-4 rounded-lg ${
            request.status === 'approved' ? 'bg-green-100' :
            request.status === 'pending' ? 'bg-yellow-100' :
            request.status === 'rejected' ? 'bg-red-100' :
            'bg-gray-100'
          }`}>
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = STATUS_ICONS[request.status]
                return <Icon className="w-5 h-5" />
              })()}
              <span className="font-medium">{LEAVE_STATUS_CONFIG[request.status].label}</span>
            </div>
          </div>

          {/* Leave Details */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Leave Type</p>
                <div className="flex items-center gap-2 mt-1">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: request.leave_type_color }}
                  />
                  <span className="font-medium">{request.leave_type_name}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-medium mt-1">
                  {formatLeaveDate(request.start_date)}
                  {request.start_date !== request.end_date && (
                    <> to {formatLeaveDate(request.end_date)}</>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.total_days} day{request.total_days !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Reason</p>
                <p className="mt-1">{request.reason}</p>
              </div>
              {request.contact_during_leave && (
                <div>
                  <p className="text-sm text-muted-foreground">Contact</p>
                  <p className="mt-1">{request.contact_during_leave}</p>
                </div>
              )}
              {request.document && (
                <div>
                  <p className="text-sm text-muted-foreground">Document</p>
                  <a
                    href={request.document}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 hover:underline mt-1"
                  >
                    <FileText className="w-4 h-4" />
                    View Document
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Approval Timeline - Enhanced with ApprovalChain */}
          {request.approvals.length > 0 && (
            <div>
              <h4 className="font-medium mb-3">Approval Workflow</h4>
              <ApprovalChain
                steps={request.approvals.map(mapApprovalToStep)}
                currentApproverId={request.current_approver}
              />
            </div>
          )}

          {/* Actions */}
          {(request.status === 'draft' || request.status === 'pending') && (
            <div className="flex gap-3 pt-4 border-t border-border">
              {request.status === 'draft' && onSubmit && (
                <Button
                  icon={Send}
                  onClick={() => onSubmit(request.id)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                >
                  Submit for Approval
                </Button>
              )}
              {onCancel && (
                <Button
                  icon={XCircle}
                  variant="danger"
                  onClick={() => (request.status === 'draft' && onDelete ? onDelete(request.id) : onCancel(request.id))}
                  className="flex-1"
                >
                  {request.status === 'draft' ? 'Delete Draft' : 'Cancel Request'}
                </Button>
              )}
            </div>
          )}
        </div>
      ) : null}
    </BaseModal>
  )
}
