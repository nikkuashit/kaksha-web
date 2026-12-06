/**
 * "Send reminders" shortcut on the Today screen. Uses the existing fee-reminder
 * endpoints: a dry run first (counts only), then the real send after confirmation.
 */
import { useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '../../shared'
import { useFeeReminderPreview, useSendFeeReminders } from '../../../hooks/useFees'

export function SendRemindersButton() {
  const [open, setOpen] = useState(false)
  const preview = useFeeReminderPreview(open)
  const send = useSendFeeReminders()

  const enabled = preview.data?.enabled
  let message: ReactNode = 'Checking which fees qualify...'
  if (preview.isError) {
    message = 'Could not check how many fees qualify. Please try again.'
  } else if (preview.data && !enabled) {
    message = (
      <>
        Fee reminders are turned off. Turn them on in{' '}
        <Link to="/admin/fees" className="underline">Fees, Reminders</Link> first.
      </>
    )
  } else if (preview.data) {
    const n = preview.data.qualifying
    message = n === 0
      ? 'No fee needs a reminder today. Everyone due has already been reminded.'
      : `${n} fee${n === 1 ? '' : 's'} need a reminder today. Their parents will be notified. Fees already reminded are skipped.`
  }
  const canSend = Boolean(preview.data?.enabled) && (preview.data?.qualifying ?? 0) > 0

  const confirm = () => {
    if (!canSend) {
      setOpen(false)
      return
    }
    send.mutate(undefined, {
      onSuccess: (r) => {
        setOpen(false)
        toast.success(`Reminders sent for ${r.sent} fee${r.sent === 1 ? '' : 's'}`)
      },
      onError: () => {
        setOpen(false)
        toast.error('Could not send reminders. Please try again.')
      },
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        <Send className="h-4 w-4" aria-hidden="true" /> Send reminders
      </button>
      <ConfirmDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title="Send fee reminders"
        variant="info"
        confirmText={canSend ? 'Send reminders' : 'Close'}
        isLoading={send.isPending}
        message={message}
      />
    </>
  )
}
