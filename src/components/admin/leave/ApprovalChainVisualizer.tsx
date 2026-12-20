/**
 * ApprovalChainVisualizer - Visual representation of leave approval workflow
 * Shows who approved, who is pending, and the approval sequence
 */

import { intlLocale } from '@/lib/locale'
import { CheckCircle2, Clock, XCircle, User, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { LeaveApproval } from '@/types/hr.types'

interface ApprovalChainVisualizerProps {
  approvals: LeaveApproval[]
  currentStatus: 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled' | 'partially_approved'
  className?: string
}

export function ApprovalChainVisualizer({ approvals, currentStatus, className }: ApprovalChainVisualizerProps) {
  if (!approvals || approvals.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base">Approval Chain</CardTitle>
          <CardDescription>No approval chain configured</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  // Sort approvals by sequence
  const sortedApprovals = [...approvals].sort((a, b) => a.sequence - b.sequence)

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">Approval Chain</CardTitle>
        <CardDescription>Request approval workflow status</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedApprovals.map((approval, index) => {
            const isLast = index === sortedApprovals.length - 1
            const statusIcon = getStatusIcon(approval.status)
            const statusColor = getStatusColor(approval.status)

            return (
              <div key={approval.id}>
                <div className="flex items-start gap-4">
                  {/* Status Icon */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${statusColor.bg}`}>
                    {statusIcon}
                  </div>

                  {/* Approval Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{approval.approver_name}</p>
                      <Badge variant={getStatusBadgeVariant(approval.status)}>
                        {approval.status}
                      </Badge>
                    </div>

                    {approval.approver_designation && (
                      <p className="text-xs text-muted-foreground mb-1">
                        {approval.approver_designation}
                      </p>
                    )}

                    {approval.acted_at && (
                      <p className="text-xs text-muted-foreground">
                        {approval.status === 'approved' ? 'Approved' : 'Rejected'} on{' '}
                        {new Date(approval.acted_at).toLocaleDateString(intlLocale(), {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}

                    {approval.comments && (
                      <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                        <p className="text-muted-foreground">Comments:</p>
                        <p className="mt-1">{approval.comments}</p>
                      </div>
                    )}

                    {approval.status === 'pending' && (
                      <p className="text-xs text-yellow-600 mt-1">Awaiting action</p>
                    )}
                  </div>

                  {/* Sequence Number */}
                  <div className="flex-shrink-0">
                    <span className="text-xs text-muted-foreground">
                      Step {approval.sequence}
                    </span>
                  </div>
                </div>

                {/* Connector Line */}
                {!isLast && (
                  <div className="ml-5 h-6 w-0.5 bg-border" />
                )}
              </div>
            )
          })}

          {/* Final Status */}
          {currentStatus === 'approved' && (
            <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <p className="text-sm font-medium text-green-700">Leave request approved</p>
            </div>
          )}

          {currentStatus === 'rejected' && (
            <div className="mt-4 p-3 bg-red-50 rounded-lg flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              <p className="text-sm font-medium text-red-700">Leave request rejected</p>
            </div>
          )}

          {currentStatus === 'cancelled' && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg flex items-center gap-2">
              <XCircle className="w-5 h-5 text-gray-600" />
              <p className="text-sm font-medium text-gray-700">Leave request cancelled</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function getStatusIcon(status: LeaveApproval['status']) {
  switch (status) {
    case 'approved':
      return <CheckCircle2 className="w-5 h-5 text-green-600" />
    case 'rejected':
      return <XCircle className="w-5 h-5 text-red-600" />
    case 'pending':
      return <Clock className="w-5 h-5 text-yellow-600" />
    case 'skipped':
      return <ChevronRight className="w-5 h-5 text-gray-400" />
    default:
      return <User className="w-5 h-5 text-gray-400" />
  }
}

function getStatusColor(status: LeaveApproval['status']) {
  switch (status) {
    case 'approved':
      return { bg: 'bg-green-100', text: 'text-green-700' }
    case 'rejected':
      return { bg: 'bg-red-100', text: 'text-red-700' }
    case 'pending':
      return { bg: 'bg-yellow-100', text: 'text-yellow-700' }
    case 'skipped':
      return { bg: 'bg-gray-100', text: 'text-gray-500' }
    default:
      return { bg: 'bg-gray-100', text: 'text-gray-500' }
  }
}

function getStatusBadgeVariant(status: LeaveApproval['status']): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'approved':
      return 'default'
    case 'rejected':
      return 'destructive'
    case 'pending':
      return 'outline'
    case 'skipped':
      return 'secondary'
    default:
      return 'secondary'
  }
}
