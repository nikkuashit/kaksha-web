/**
 * Clearance Progress Component
 *
 * Displays the TC clearance workflow steps with status indicators.
 */

import { intlLocale } from '@/lib/locale'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Circle,
  Building2,
  BookOpen,
  Bus,
  Wallet,
  Settings,
  GraduationCap,
} from 'lucide-react'
import type { RequestClearance } from '../../types/workflow.types'

interface ClearanceProgressProps {
  clearances: RequestClearance[]
  currentStep?: number | null
  status: string
}

const DEPARTMENT_ICONS: Record<string, typeof Building2> = {
  class_teacher: GraduationCap,
  library: BookOpen,
  transport: Bus,
  accounts: Wallet,
  admin: Settings,
  principal: Building2,
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: typeof Clock }> = {
  pending: { color: 'text-gray-500', bg: 'bg-gray-100', icon: Circle },
  in_progress: { color: 'text-amber-500', bg: 'bg-amber-100', icon: Clock },
  cleared: { color: 'text-emerald-500', bg: 'bg-emerald-100', icon: CheckCircle2 },
  denied: { color: 'text-red-500', bg: 'bg-red-100', icon: XCircle },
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

export function ClearanceProgress({ clearances, currentStep }: ClearanceProgressProps) {
  if (!clearances || clearances.length === 0) {
    return (
      <div className="text-center py-8">
        <Building2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
        <p className="text-muted-foreground">No clearance steps for this request</p>
      </div>
    )
  }

  // Sort by order
  const sortedClearances = [...clearances].sort((a, b) => a.order - b.order)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-5 h-5 text-foreground" />
        <h3 className="font-medium text-foreground">TC Clearance Progress</h3>
      </div>

      <div className="relative">
        {/* Progress Line */}
        <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-border" />

        {/* Steps */}
        <div className="space-y-4">
          {sortedClearances.map((clearance) => {
            const statusConfig = STATUS_CONFIG[clearance.status] || STATUS_CONFIG.pending
            const StatusIcon = statusConfig.icon
            const DeptIcon = DEPARTMENT_ICONS[clearance.department] || Building2
            const isActive = currentStep === clearance.order
            const isPast = clearance.status === 'cleared' || clearance.status === 'denied'

            return (
              <div
                key={clearance.id}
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
                    <DeptIcon className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium text-foreground">{clearance.department_name}</span>
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded capitalize ${statusConfig.bg} ${statusConfig.color}`}
                    >
                      {clearance.status_display}
                    </span>
                  </div>

                  {clearance.cleared_by_name && (
                    <p className="text-sm text-muted-foreground">
                      {clearance.status === 'cleared' ? 'Cleared' : 'Processed'} by{' '}
                      {clearance.cleared_by_name}
                      {clearance.cleared_at && ` on ${formatDate(clearance.cleared_at)}`}
                    </p>
                  )}

                  {clearance.remarks && (
                    <p className="text-sm text-foreground mt-2 p-2 bg-muted/50 rounded">
                      {clearance.remarks}
                    </p>
                  )}

                  {/* Pending Items */}
                  {clearance.pending_items && clearance.pending_items.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-amber-600 mb-1">Pending Items:</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {clearance.pending_items.map((item, i) => (
                          <li key={i} className="flex items-center gap-1">
                            <Circle className="w-2 h-2" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Step Number */}
                <div className="text-xs text-muted-foreground shrink-0">
                  Step {clearance.order}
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
            {sortedClearances.filter((c) => c.status === 'cleared').length} of{' '}
            {sortedClearances.length} departments cleared
          </span>
        </div>
        <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{
              width: `${(sortedClearances.filter((c) => c.status === 'cleared').length / sortedClearances.length) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default ClearanceProgress
