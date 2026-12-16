/**
 * ConfirmDialog - Reusable confirmation dialog
 * Used for delete confirmations and other destructive actions
 */

import { ReactNode, useEffect, useId } from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: ReactNode
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'info'
  isLoading?: boolean
}

const variantConfig = {
  danger: {
    icon: 'bg-destructive/10',
    iconColor: 'text-destructive',
    button: 'bg-destructive hover:bg-destructive/90',
  },
  warning: {
    icon: 'bg-yellow-100',
    iconColor: 'text-yellow-600',
    button: 'bg-yellow-600 hover:bg-yellow-700',
  },
  info: {
    icon: 'bg-blue-100',
    iconColor: 'text-blue-600',
    button: 'bg-blue-600 hover:bg-blue-700',
  },
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}: ConfirmDialogProps) {
  const titleId = useId()
  const messageId = useId()

  // Escape closes the dialog (unless it is busy), as a keyboard user expects.
  useEffect(() => {
    if (!isOpen) {return undefined}
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {onClose()}
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, isLoading, onClose])

  if (!isOpen) return null

  const config = variantConfig[variant]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        role={variant === 'danger' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6"
      >
        <div className="flex items-start gap-4">
          <div className={cn('p-3 rounded-full', config.icon)}>
            <AlertTriangle className={cn('w-6 h-6', config.iconColor)} />
          </div>
          <div className="flex-1">
            <h2 id={titleId} className="text-xl font-bold text-foreground mb-2">{title}</h2>
            <div id={messageId} className="text-muted-foreground">{message}</div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              'px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50',
              config.button
            )}
          >
            {isLoading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
