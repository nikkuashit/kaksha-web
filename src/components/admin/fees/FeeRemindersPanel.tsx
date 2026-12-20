/**
 * Fee reminders tab: settings form, "send now" with a preview count, and the recent log.
 */
import { intlLocale } from '@/lib/locale'
import { useEffect, useState } from 'react'
import { BellRing, Send } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '../../shared'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/loading-skeleton'
import {
  useFeeReminderSettings,
  useUpdateFeeReminderSettings,
  useFeeReminderPreview,
  useSendFeeReminders,
  useFeeReminderLog,
} from '../../../hooks/useFees'
import { stageLabel, parseDays } from './feeReminderUtils'
import type { FeeReminderRunResult, FeeReminderSettings } from '../../../types/fees.types'

const CHANNEL_LABEL = { in_app: 'App + push', sms: 'SMS (recorded)', email: 'Email (recorded)' } as const

export function FeeRemindersPanel() {
  const settingsQuery = useFeeReminderSettings()
  const update = useUpdateFeeReminderSettings()
  const send = useSendFeeReminders()
  const [page, setPage] = useState(1)
  const logQuery = useFeeReminderLog(page)

  const [form, setForm] = useState<FeeReminderSettings | null>(null)
  const [daysText, setDaysText] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState<FeeReminderRunResult | null>(null)

  useEffect(() => {
    if (settingsQuery.data) {
      setForm(settingsQuery.data)
      setDaysText(settingsQuery.data.days_before_due.join(', '))
    }
  }, [settingsQuery.data])

  const saved = settingsQuery.data
  const preview = useFeeReminderPreview(confirmOpen && Boolean(saved?.enabled))

  if (settingsQuery.isLoading) {return <TableSkeleton rows={4} columns={3} />}
  if (settingsQuery.isError || !form || !saved) {
    return <ErrorState title="Could not load reminder settings" onRetry={() => settingsQuery.refetch()} />
  }

  const days = parseDays(daysText)
  const valid =
    days !== null && form.overdue_every_days >= 1 && form.overdue_every_days <= 90 &&
    form.max_overdue_reminders >= 0 && form.max_overdue_reminders <= 20
  const dirty = JSON.stringify({ ...form, days_before_due: days }) !== JSON.stringify(saved)

  const handleSave = () => {
    if (!valid || !days) {return}
    update.mutate(
      { ...form, days_before_due: days },
      {
        onSuccess: () => toast.success('Reminder settings saved'),
        onError: () => toast.error('Could not save the settings. Please try again.'),
      }
    )
  }

  const handleSend = () => {
    send.mutate(undefined, {
      onSuccess: (r) => {
        setResult(r)
        setConfirmOpen(false)
        toast.success(`Reminders sent for ${r.sent} fee${r.sent === 1 ? '' : 's'}`)
      },
      onError: () => {
        setConfirmOpen(false)
        toast.error('Could not send reminders. Please try again.')
      },
    })
  }

  const log = logQuery.data
  const pageCount = log ? Math.max(1, Math.ceil(log.count / 20)) : 1

  return (
    <div className="space-y-8">
      <section className="space-y-4" aria-labelledby="reminder-settings-title">
        <h2 id="reminder-settings-title" className="text-lg font-semibold text-foreground">Reminder settings</h2>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            className="h-4 w-4"
          />
          <span className="text-sm font-medium">Send fee reminders to parents</span>
        </label>
        {!form.enabled && (
          <p className="text-sm text-muted-foreground">
            Off by default. Parents are not messaged until you turn this on and save.
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="rem-days" className="block text-sm font-medium mb-1">Days before due date</label>
            <input
              id="rem-days"
              value={daysText}
              onChange={(e) => setDaysText(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg"
              aria-invalid={days === null}
            />
            <p className={`text-xs mt-1 ${days === null ? 'text-destructive' : 'text-muted-foreground'}`}>
              {days === null ? 'Use whole numbers 0 to 30, separated by commas.' : 'Comma separated. 0 means on the due date.'}
            </p>
          </div>
          <div>
            <label htmlFor="rem-every" className="block text-sm font-medium mb-1">Repeat when overdue (days)</label>
            <input
              id="rem-every"
              type="number" min={1} max={90}
              value={form.overdue_every_days}
              onChange={(e) => setForm({ ...form, overdue_every_days: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-border rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="rem-max" className="block text-sm font-medium mb-1">Maximum overdue reminders</label>
            <input
              id="rem-max"
              type="number" min={0} max={20}
              value={form.max_overdue_reminders}
              onChange={(e) => setForm({ ...form, max_overdue_reminders: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-border rounded-lg"
            />
            <p className="text-xs mt-1 text-muted-foreground">0 stops reminders once the fee is overdue.</p>
          </div>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Channels</legend>
          <p className="text-sm text-muted-foreground">In-app notification and phone push are always used.</p>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={form.send_sms} className="h-4 w-4"
              onChange={(e) => setForm({ ...form, send_sms: e.target.checked })} />
            <span className="text-sm">SMS</span>
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={form.send_email} className="h-4 w-4"
              onChange={(e) => setForm({ ...form, send_email: e.target.checked })} />
            <span className="text-sm">Email</span>
          </label>
          {(form.send_sms || form.send_email) && (
            <p role="note" className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              SMS and email are only recorded in the communication log for now. Nothing is delivered
              until an SMS or email provider is connected.
            </p>
          )}
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSave}
            disabled={!valid || !dirty || update.isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50"
          >
            {update.isPending ? 'Saving...' : 'Save settings'}
          </button>
          <button
            onClick={() => { setResult(null); setConfirmOpen(true) }}
            disabled={dirty}
            title={dirty ? 'Save your changes first' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Send reminders now
          </button>
        </div>
        {result && (
          <p role="status" className="text-sm text-foreground">
            Last run: {result.sent} sent, {result.skipped} skipped, {result.failed} failed.
          </p>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="reminder-log-title">
        <h2 id="reminder-log-title" className="text-lg font-semibold text-foreground">Recent reminders</h2>
        {logQuery.isLoading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : logQuery.isError || !log ? (
          <ErrorState title="Could not load the reminder log" onRetry={() => logQuery.refetch()} />
        ) : log.results.length === 0 ? (
          <EmptyState icon={BellRing} title="No reminders sent yet"
            description="Reminders appear here after the first run." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-border">
                    <th className="py-2 pr-4">When</th><th className="py-2 pr-4">Student</th>
                    <th className="py-2 pr-4">Fee</th><th className="py-2 pr-4">Stage</th>
                    <th className="py-2 pr-4">Channel</th><th className="py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {log.results.map((row) => (
                    <tr key={row.id} className="border-b border-border">
                      <td className="py-2 pr-4 whitespace-nowrap">{new Date(row.sent_at).toLocaleString(intlLocale())}</td>
                      <td className="py-2 pr-4">{row.student_name}</td>
                      <td className="py-2 pr-4">{row.fee_name}</td>
                      <td className="py-2 pr-4">{stageLabel(row.stage)}</td>
                      <td className="py-2 pr-4">{CHANNEL_LABEL[row.channel] ?? row.channel}</td>
                      <td className="py-2">
                        {row.success ? <span className="text-green-700">Sent</span>
                          : <span className="text-destructive" title={row.error}>Failed</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pageCount > 1 && (
              <div className="flex items-center justify-end gap-3 text-sm">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                  className="px-3 py-1 border border-border rounded disabled:opacity-50">Previous</button>
                <span>Page {page} of {pageCount}</span>
                <button disabled={!log.next} onClick={() => setPage(page + 1)}
                  className="px-3 py-1 border border-border rounded disabled:opacity-50">Next</button>
              </div>
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSend}
        title="Send fee reminders now"
        variant="info"
        confirmText="Send reminders"
        isLoading={send.isPending}
        message={
          !saved.enabled
            ? 'Reminders are turned off. Turn them on and save first.'
            : preview.isLoading
              ? 'Checking which fees qualify...'
              : preview.isError || !preview.data
                ? 'Could not check how many fees qualify. You can still send.'
                : `${preview.data.qualifying} fee${preview.data.qualifying === 1 ? '' : 's'} need a reminder today. Parents of those students will be notified. Fees already reminded are skipped.`
        }
      />
    </div>
  )
}
