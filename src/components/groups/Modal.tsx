/**
 * Small accessible modal used by the group screens: role=dialog, labelled,
 * Escape closes (unless `dismissible` is false), focus moves inside on open
 * and returns to the opener on close.
 */
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ModalProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  /** When false, Escape and the backdrop do not close it (e.g. one-time credentials on screen). */
  dismissible?: boolean
  wide?: boolean
}

export function Modal({ title, description, onClose, children, dismissible = true, wide = false }: ModalProps) {
  const { t } = useTranslation('common')
  const titleId = useId()
  const descId = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const first = panel.current?.querySelector<HTMLElement>(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])',
    )
    ;(first ?? panel.current)?.focus()
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    if (!dismissible) {return undefined}
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {onClose()}
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dismissible, onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) {onClose()}
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`bg-white shadow-xl w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92dvh] overflow-y-auto rounded-t-xl sm:rounded-xl focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 p-5 border-b border-border">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-foreground">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm text-muted-foreground mt-1">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="p-2 -m-2 text-muted-foreground hover:text-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          )}
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
