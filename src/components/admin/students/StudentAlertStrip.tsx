/**
 * Alert strip for the student header: one chip per alert (icon by type, colour by severity).
 * Clicking a chip opens a details dialog. School admins also get a "Manage alerts" dialog for
 * custom alerts (gifted, scholarship, athlete, 504-style note).
 */
import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, Flag, HeartPulse, Plus, ShieldAlert, Star, Trash2, Wallet, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/loading-skeleton'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  useCreateCustomAlert, useCustomAlerts, useDeleteCustomAlert, useStudentAlerts,
} from '@/hooks/useStudentAlerts'
import {
  SEVERITY_STYLES, type AlertSeverity, type AlertType, type StudentAlertItem,
} from '@/services/api/studentAlertsApi'
import { guardianErrorMessage } from '@/services/api/guardiansApi'

const ALERT_ICONS: Record<AlertType, LucideIcon> = {
  custom: Star,
  guardian_restriction: ShieldAlert,
  fee_due: Wallet,
  behaviour: Flag,
  medical: HeartPulse,
}

const TYPE_LABELS: Record<AlertType, string> = {
  custom: 'Note',
  guardian_restriction: 'Pickup restriction',
  fee_due: 'Fees',
  behaviour: 'Behaviour',
  medical: 'Medical',
}

export function AlertChip({ alert, onClick }: { alert: StudentAlertItem; onClick: () => void }) {
  const Icon = ALERT_ICONS[alert.type] ?? AlertTriangle
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${SEVERITY_STYLES[alert.severity].label}: ${alert.title}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${SEVERITY_STYLES[alert.severity].chip}`}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {alert.title}
    </button>
  )
}

function AlertDetailsDialog({ alert, onClose }: { alert: StudentAlertItem | null; onClose: () => void }) {
  return (
    <Dialog open={alert !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {alert && (
          <>
            <DialogHeader>
              <DialogTitle>{alert.title}</DialogTitle>
              <DialogDescription>
                {TYPE_LABELS[alert.type]} alert, {SEVERITY_STYLES[alert.severity].label.toLowerCase()} severity
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-foreground whitespace-pre-wrap">{alert.summary || 'No further details.'}</p>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ManageAlertsDialog({ studentId, open, onClose }: { studentId: string; open: boolean; onClose: () => void }) {
  const { data: alerts = [], isLoading, isError, refetch } = useCustomAlerts(studentId)
  const create = useCreateCustomAlert(studentId)
  const remove = useDeleteCustomAlert(studentId)
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [severity, setSeverity] = useState<AlertSeverity>('info')

  const add = async () => {
    if (!title.trim()) {
      toast.error('Enter a title for the alert.')
      return
    }
    try {
      await create.mutateAsync({ title: title.trim(), detail: detail.trim(), severity })
      setTitle('')
      setDetail('')
      toast.success('Alert added.')
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Custom alerts</DialogTitle>
          <DialogDescription>Shown to school staff in the student header.</DialogDescription>
        </DialogHeader>
        {isLoading && <Skeleton className="h-16 w-full" />}
        {isError && <ErrorState title="Could not load alerts" onRetry={() => refetch()} />}
        {!isLoading && !isError && alerts.length === 0 && (
          <p className="text-sm text-muted-foreground">No custom alerts yet.</p>
        )}
        <ul className="space-y-2">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-2 rounded-md border border-border p-2">
              <div>
                <p className="text-sm font-medium">{a.title}</p>
                {a.detail && <p className="text-xs text-muted-foreground">{a.detail}</p>}
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete alert ${a.title}`}
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(a.id, { onError: (e) => toast.error(guardianErrorMessage(e)) })
                }
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-border pt-3">
          <Label htmlFor="alert-title">Title</Label>
          <Input id="alert-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          <Label htmlFor="alert-detail">Details</Label>
          <Textarea id="alert-detail" value={detail} onChange={(e) => setDetail(e.target.value)} />
          <Label htmlFor="alert-severity">Severity</Label>
          <select
            id="alert-severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
            className="h-9 w-full rounded-md border border-border bg-white px-2 text-sm"
          >
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <DialogFooter>
          <Button onClick={add} disabled={create.isPending}>
            <Plus className="w-4 h-4" /> Add alert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function StudentAlertStrip({ studentId, canManage = false }: { studentId: string; canManage?: boolean }) {
  const { data, isLoading, isError, refetch } = useStudentAlerts(studentId)
  const [open, setOpen] = useState<StudentAlertItem | null>(null)
  const [manage, setManage] = useState(false)

  if (isLoading) {return <Skeleton className="h-7 w-64" />}
  if (isError) {
    return (
      <p className="text-xs text-muted-foreground">
        Alerts could not be loaded.{' '}
        <button type="button" className="underline" onClick={() => refetch()}>Retry</button>
      </p>
    )
  }
  const alerts = data?.results ?? []

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Student alerts">
      {alerts.length === 0 && <span className="text-xs text-muted-foreground">No alerts</span>}
      {alerts.map((a, i) => (
        <AlertChip key={`${a.type}-${a.id ?? i}`} alert={a} onClick={() => setOpen(a)} />
      ))}
      {canManage && (
        <Button size="xs" variant="outline" onClick={() => setManage(true)}>
          Manage alerts
        </Button>
      )}
      <AlertDetailsDialog alert={open} onClose={() => setOpen(null)} />
      {canManage && <ManageAlertsDialog studentId={studentId} open={manage} onClose={() => setManage(false)} />}
    </div>
  )
}
