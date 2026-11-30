import { useCallback, useRef, useState, type ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Textarea } from '@/components/ui/textarea'

export interface ConfirmOptions {
  title: string
  /** State the consequence, e.g. "The certificate will be issued and cannot be undone." */
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  /** When set, a required reason textarea is shown and its value is returned. */
  reasonLabel?: string
}

interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean
  onResolve: (confirmed: boolean, reason?: string) => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  reasonLabel,
  onResolve,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('')
  const needsReason = !!reasonLabel
  const canConfirm = !needsReason || reason.trim().length > 0
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onResolve(false)
          setReason('')
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {needsReason && (
          <div className="space-y-1">
            <label htmlFor="confirm-reason" className="text-sm font-medium">
              {reasonLabel} <span className="text-red-600" aria-hidden="true">*</span>
            </label>
            <Textarea
              id="confirm-reason"
              value={reason}
              required
              aria-required="true"
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? 'destructive' : 'default'}
            disabled={!canConfirm}
            onClick={(e) => {
              if (!canConfirm) {
                e.preventDefault()
                return
              }
              onResolve(true, reason.trim())
              setReason('')
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Promise-based confirmation.
 *   const { confirm, confirmWithReason, dialog } = useConfirm()
 *   if (!(await confirm({ title, description, destructive: true }))) return
 * Render `{dialog}` once in the component tree.
 */
export function useConfirm() {
  const [state, setState] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((v: { ok: boolean; reason?: string }) => void) | null>(null)

  const ask = useCallback((opts: ConfirmOptions) => {
    return new Promise<{ ok: boolean; reason?: string }>((resolve) => {
      resolver.current?.({ ok: false })
      resolver.current = resolve
      setState(opts)
    })
  }, [])

  const confirm = useCallback(async (opts: ConfirmOptions) => (await ask(opts)).ok, [ask])

  /** Resolves to the trimmed reason, or null if cancelled. */
  const confirmWithReason = useCallback(
    async (opts: ConfirmOptions & { reasonLabel: string }) => {
      const r = await ask(opts)
      return r.ok ? (r.reason ?? '') : null
    },
    [ask],
  )

  const handleResolve = useCallback((ok: boolean, reason?: string) => {
    resolver.current?.({ ok, reason })
    resolver.current = null
    setState(null)
  }, [])

  const dialog = state ? (
    <ConfirmDialog open {...state} onResolve={handleResolve} />
  ) : null

  return { confirm, confirmWithReason, dialog }
}
