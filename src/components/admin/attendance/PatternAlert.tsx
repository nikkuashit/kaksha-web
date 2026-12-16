/**
 * PatternAlert Component
 * Alert for consecutive absence patterns
 */

import { AlertTriangle, Bell, FileText, X } from 'lucide-react'
import { cn } from '../../../lib/utils'

interface PatternAlertProps {
  isOpen: boolean
  studentName: string
  consecutiveDays: number
  onClose: () => void
  onNotifyParents: () => void
  onAddNote: () => void
  className?: string
}

export function PatternAlert({
  isOpen,
  studentName,
  consecutiveDays,
  onClose,
  onNotifyParents,
  onAddNote,
  className,
}: PatternAlertProps) {
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40 animate-in fade-in duration-200" onClick={onClose} />

      {/* Alert Dialog */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl shadow-xl z-50 animate-in zoom-in-95 duration-200 m-4">
        {/* Header */}
        <div className="flex items-start justify-between p-6 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">You noticed</h3>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="font-medium text-foreground">{studentName}</span> has been absent{' '}
                <span className="font-bold text-amber-600">{consecutiveDays} consecutive days</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-sm text-amber-800">
              This pattern may indicate a wellness concern. Consider reaching out to the student's family.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 pt-2 space-y-2">
          <button
            onClick={() => {
              onNotifyParents()
              onClose()
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Bell className="w-4 h-4" />
            Notify Parents
          </button>
          <button
            onClick={() => {
              onAddNote()
              onClose()
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-muted text-foreground font-medium rounded-lg hover:bg-muted/80 transition-colors"
          >
            <FileText className="w-4 h-4" />
            Add Wellness Note
          </button>
        </div>
      </div>
    </>
  )
}
