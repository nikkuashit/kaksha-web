/**
 * Approval Progress Component
 *
 * Displays the approval workflow steps with status indicators.
 */

import { intlLocale } from '@/lib/locale'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Circle,
  User,
  Users,
  Shield,
} from 'lucide-react'
import type { RequestApproval } from '../../types/workflow.types'

interface ApprovalProgressProps {
  approvals: RequestApproval[]
  currentStep?: number | null
  status: string
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: typeof Clock }> = {
  pending: { color: 'text-gray-500', bg: 'bg-gray-100', icon: Circle },
  approved: { color: 'text-emerald-500', bg: 'bg-emerald-100', icon: CheckCircle2 },
  rejected: { color: 'text-red-500', bg: 'bg-red-100', icon: XCircle },
  skipped: { color: 'text-purple-500', bg: 'bg-purple-100', icon: Shield },
}

function formatDate(dateString: string | null): string {
  if (!dateString) {return '-'}
  return new Date(dateString).toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ApprovalProgress({ approvals, currentStep }: ApprovalProgressProps) {
  if (!approvals || approvals.length === 0) {
    return (
      <div className="text-center py-8">
        <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
        <p className="text-muted-foreground">No approval steps for this request</p>
      </div>
    )
  }

  // Sort by step order
  const sortedApprovals = [...approvals].sort((a, b) => a.step_order - b.step_order)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-5 h-5 text-foreground" />
        <h3 className="font-medium text-foreground">Approval Workflow</h3>
      </div>

      <div className="relative">
        {/* Progress Line */}
        <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-border" />

        {/* Steps */}
        <div className="space-y-4">
          {sortedApprovals.map((approval) => {
            const statusConfig = STATUS_CONFIG[approval.status] || STATUS_CONFIG.pending
            const StatusIcon = statusConfig.icon
            const isActive = currentStep === approval.step_order
            const isPast =
              approval.status === 'approved' ||
              approval.status === 'rejected' ||
              approval.status === 'skipped'

            return (
              <div
                key={approval.id}
                className={`relative flex items-start gap-4 p-4 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-50 border border-blue-200'
                    : isPast
                      ? 'bg-muted/30'
                      : 'bg-white'
                }`}
              >
                {/* Status Icon */}
                <div
                  className={`relative z-10 p-2 rounded-full ${statusConfig.bg} ${
                    isActive ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                  }`}
                >
                  <StatusIcon className={`w-5 h-5 ${statusConfig.color}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-foreground">{approval.step_name}</span>
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded capitalize ${statusConfig.bg} ${statusConfig.color}`}
                    >
                      {approval.status_display}
                    </span>
                    {approval.is_final && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded bg-amber-100 text-amber-700">
                        Final
                      </span>
                    )}
                  </div>

                  {/* Approver Role */}
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <User className="w-3 h-3" />
                    Approver: {approval.approver_role_name || 'Not assigned'}
                  </p>

                  {/* Approved By */}
                  {approval.approved_by_name && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {approval.status === 'approved'
                        ? 'Approved'
                        : approval.status === 'rejected'
                          ? 'Rejected'
                          : 'Processed'}{' '}
                      by {approval.approved_by_name}
                      {approval.approved_at && ` on ${formatDate(approval.approved_at)}`}
                    </p>
                  )}

                  {/* Comments */}
                  {approval.comments && (
                    <p className="text-sm text-foreground mt-2 p-2 bg-muted/50 rounded">
                      {approval.comments}
                    </p>
                  )}

                  {/* Conditions */}
                  {approval.conditions && Object.keys(approval.conditions).length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      <span className="font-medium">Conditions: </span>
                      {Object.entries(approval.conditions)
                        .map(([key, value]) => `${key}: ${String(value)}`)
                        .join(', ')}
                    </div>
                  )}
                </div>

                {/* Step Number */}
                <div className="text-xs text-muted-foreground shrink-0">
                  Step {approval.step_order}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 p-4 bg-muted/30 rounded-lg">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium text-foreground">
            {sortedApprovals.filter((a) => a.status === 'approved' || a.status === 'skipped').length}{' '}
            of {sortedApprovals.length} steps completed
          </span>
        </div>
        <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              sortedApprovals.some((a) => a.status === 'rejected')
                ? 'bg-red-500'
                : 'bg-emerald-500'
            }`}
            style={{
              width: `${(sortedApprovals.filter((a) => a.status === 'approved' || a.status === 'skipped').length / sortedApprovals.length) * 100}%`,
            }}
          />
        </div>
        {sortedApprovals.some((a) => a.status === 'rejected') && (
          <p className="mt-2 text-xs text-red-500">
            Request was rejected at step{' '}
            {sortedApprovals.find((a) => a.status === 'rejected')?.step_order}
          </p>
        )}
      </div>
    </div>
  )
}

export default ApprovalProgress
