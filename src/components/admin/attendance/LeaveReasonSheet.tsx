/**
 * LeaveReasonSheet Component
 * Modal for selecting leave reason (triggered by long press)
 */

import { X, Calendar, Stethoscope, Plane, Home, FileText } from 'lucide-react'
import { cn } from '../../../lib/utils'

interface LeaveReasonSheetProps {
  isOpen: boolean
  studentName: string
  onClose: () => void
  onSelect: (reason: string, status: 'late' | 'excused') => void
}

const LEAVE_REASONS = [
  {
    id: 'medical',
    label: 'Medical Leave',
    icon: Stethoscope,
    status: 'excused' as const,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  {
    id: 'family',
    label: 'Family Emergency',
    icon: Home,
    status: 'excused' as const,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
  },
  {
    id: 'vacation',
    label: 'Vacation',
    icon: Plane,
    status: 'excused' as const,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
  },
  {
    id: 'late',
    label: 'Late Arrival',
    icon: Calendar,
    status: 'late' as const,
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
  },
  {
    id: 'other',
    label: 'Other Reason',
    icon: FileText,
    status: 'excused' as const,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
  },
]

export function LeaveReasonSheet({ isOpen, studentName, onClose, onSelect }: LeaveReasonSheetProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40 animate-in fade-in duration-200" onClick={onClose} />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-xl z-50 animate-in slide-in-from-bottom duration-300 max-w-2xl mx-auto max-h-[85dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Select Leave Reason</h3>
            <p className="text-sm text-muted-foreground">{studentName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reasons Grid */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60dvh] overflow-y-auto">
          {LEAVE_REASONS.map((reason) => {
            const Icon = reason.icon
            return (
              <button
                key={reason.id}
                onClick={() => onSelect(reason.label, reason.status)}
                className={cn(
                  'flex items-center gap-3 p-4 rounded-lg border-2 transition-all',
                  'hover:shadow-md hover:scale-[1.02]',
                  reason.bgColor,
                  reason.borderColor
                )}
              >
                <div className={cn('p-2 rounded-lg bg-white', reason.color)}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 text-left">
                  <div className={cn('font-medium', reason.color)}>{reason.label}</div>
                  <div className="text-xs text-muted-foreground capitalize">{reason.status}</div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </>
  )
}
