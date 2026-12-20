/**
 * ApprovalChain - Visual timeline component for multi-step approval workflows
 *
 * Features:
 * - Vertical timeline with connecting lines
 * - Avatar/initials for each approver
 * - Status indicators (pending, approved, rejected, skipped)
 * - Timestamps and comments
 * - Current step highlighting
 */

import { intlLocale } from '@/lib/locale'
import { CheckCircle2, XCircle, Clock, SkipForward, User, MessageSquare } from 'lucide-react'
import { cn } from '../../lib/utils'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'skipped'

export interface ApprovalStep {
  id: string
  sequence: number
  approverName: string
  approverDesignation?: string | null
  approverAvatar?: string | null
  status: ApprovalStatus
  comments?: string | null
  actedAt?: string | null
  createdAt?: string
}

export interface ApprovalChainProps {
  steps: ApprovalStep[]
  currentApproverId?: string | null
  className?: string
  showTimeline?: boolean
  compact?: boolean
}

const STATUS_CONFIG: Record<ApprovalStatus, {
  icon: typeof Clock
  bgColor: string
  iconColor: string
  borderColor: string
  label: string
}> = {
  pending: {
    icon: Clock,
    bgColor: 'bg-yellow-50',
    iconColor: 'text-yellow-600',
    borderColor: 'border-yellow-400',
    label: 'Pending',
  },
  approved: {
    icon: CheckCircle2,
    bgColor: 'bg-green-50',
    iconColor: 'text-green-600',
    borderColor: 'border-green-400',
    label: 'Approved',
  },
  rejected: {
    icon: XCircle,
    bgColor: 'bg-red-50',
    iconColor: 'text-red-600',
    borderColor: 'border-red-400',
    label: 'Rejected',
  },
  skipped: {
    icon: SkipForward,
    bgColor: 'bg-gray-50',
    iconColor: 'text-gray-400',
    borderColor: 'border-gray-300',
    label: 'Skipped',
  },
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ApprovalChain({
  steps,
  currentApproverId,
  className,
  showTimeline = true,
  compact = false,
}: ApprovalChainProps) {
  if (!steps.length) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No approval steps configured
      </div>
    )
  }

  const sortedSteps = [...steps].sort((a, b) => a.sequence - b.sequence)

  return (
    <div className={cn('space-y-0', className)}>
      {sortedSteps.map((step, index) => {
        const config = STATUS_CONFIG[step.status]
        const Icon = config.icon
        const isLast = index === sortedSteps.length - 1
        const isCurrent = step.id === currentApproverId

        return (
          <div key={step.id} className="relative">
            {/* Timeline Connector */}
            {showTimeline && !isLast && (
              <div
                className={cn(
                  'absolute left-5 top-12 w-0.5 h-full -translate-x-1/2',
                  step.status === 'approved'
                    ? 'bg-green-300'
                    : step.status === 'rejected'
                    ? 'bg-red-300'
                    : 'bg-gray-200'
                )}
                style={{ height: compact ? '32px' : '48px' }}
              />
            )}

            {/* Step Content */}
            <div
              className={cn(
                'relative flex gap-3 p-3 rounded-lg transition-colors',
                isCurrent && 'bg-blue-50 ring-2 ring-blue-300',
                !isCurrent && config.bgColor
              )}
            >
              {/* Avatar/Icon */}
              <div className="flex-shrink-0">
                {step.approverAvatar ? (
                  <img
                    src={step.approverAvatar}
                    alt={step.approverName}
                    className={cn(
                      'w-10 h-10 rounded-full object-cover border-2',
                      config.borderColor
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center border-2 font-medium text-sm',
                      config.borderColor,
                      config.bgColor,
                      config.iconColor
                    )}
                  >
                    {getInitials(step.approverName)}
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-foreground truncate">
                      {step.approverName}
                    </p>
                    {step.approverDesignation && (
                      <p className="text-xs text-muted-foreground truncate">
                        {step.approverDesignation}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Icon className={cn('w-4 h-4', config.iconColor)} />
                    <span
                      className={cn(
                        'text-xs font-medium px-2 py-0.5 rounded-full',
                        step.status === 'approved' && 'bg-green-100 text-green-700',
                        step.status === 'rejected' && 'bg-red-100 text-red-700',
                        step.status === 'pending' && 'bg-yellow-100 text-yellow-700',
                        step.status === 'skipped' && 'bg-gray-100 text-gray-600'
                      )}
                    >
                      {config.label}
                    </span>
                  </div>
                </div>

                {/* Timestamp */}
                {step.actedAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDateTime(step.actedAt)}
                  </p>
                )}

                {/* Comments */}
                {step.comments && !compact && (
                  <div className="mt-2 flex items-start gap-1.5 text-sm bg-white/50 rounded p-2">
                    <MessageSquare className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <p className="text-muted-foreground italic">"{step.comments}"</p>
                  </div>
                )}
              </div>
            </div>

            {/* Spacer */}
            {!isLast && <div className={cn(compact ? 'h-2' : 'h-4')} />}
          </div>
        )
      })}
    </div>
  )
}

// Simplified inline approval status for tables/lists
export interface ApprovalStatusInlineProps {
  steps: ApprovalStep[]
  className?: string
}

export function ApprovalStatusInline({ steps, className }: ApprovalStatusInlineProps) {
  const sortedSteps = [...steps].sort((a, b) => a.sequence - b.sequence)

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {sortedSteps.map((step, index) => {
        const config = STATUS_CONFIG[step.status]
        const Icon = config.icon

        return (
          <div
            key={step.id}
            className="flex items-center"
            title={`${step.approverName} - ${config.label}`}
          >
            {index > 0 && (
              <div
                className={cn(
                  'w-4 h-0.5',
                  step.status === 'approved'
                    ? 'bg-green-400'
                    : step.status === 'rejected'
                    ? 'bg-red-400'
                    : 'bg-gray-200'
                )}
              />
            )}
            <div
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center',
                config.bgColor
              )}
            >
              <Icon className={cn('w-3.5 h-3.5', config.iconColor)} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// Helper to convert API response to ApprovalStep format
export function mapApprovalToStep(approval: {
  id: string
  sequence: number
  approver_name: string
  approver_designation?: string | null
  status: string
  comments?: string | null
  acted_at?: string | null
  created_at?: string
}): ApprovalStep {
  return {
    id: approval.id,
    sequence: approval.sequence,
    approverName: approval.approver_name,
    approverDesignation: approval.approver_designation,
    status: approval.status as ApprovalStatus,
    comments: approval.comments,
    actedAt: approval.acted_at,
    createdAt: approval.created_at,
  }
}
