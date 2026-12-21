import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { RefreshCw } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCallTaskActions, useCallTasks } from '../../hooks/useHub'
import { hubApi, hubErrorMessages, type CallContact, type CallTask } from '../../services/api/hubApi'
import { contactsOf, filterTasks, isOverdue, type TaskFilter } from '../../lib/hubCallTasks'
import { LoadError, LoadingBlock, SeverityChip } from './hubUi'
import { buttonPrimary, buttonSecondary, eventName, useFormatDateTime } from './hubHelpers'
import { MaskedPhone } from './MaskedPhone'
import { CompleteTaskDialog, ReassignTaskDialog } from './CallTaskDialogs'

const FILTERS: TaskFilter[] = ['open', 'mine', 'done']

interface CardProps {
  task: CallTask
  userId: number | null
  canAct: boolean
  canReassign: boolean
  onComplete: (t: CallTask) => void
  onReassign: (t: CallTask) => void
}

export function CallTaskCard({ task, userId, canAct, canReassign, onComplete, onReassign }: CardProps) {
  const { t } = useTranslation('hub')
  const fmt = useFormatDateTime()
  const { claim } = useCallTaskActions()
  const [error, setError] = useState<string | null>(null)
  const open = task.status === 'open' || task.status === 'in_progress'
  const mine = userId !== null && task.assigned_to === userId
  const unassigned = task.assigned_to === null
  const overdue = isOverdue(task)
  const contacts = contactsOf(task)
  const titleId = `task-${task.id}`
  // One audited request fetches every number of this task; each "Reveal" button then reads its own.
  const revealed = useRef<Promise<CallContact[]> | null>(null)
  const revealPhone = async (index: number): Promise<string> => {
    if (revealed.current === null) {
      revealed.current = hubApi.revealCallTask(task.id).then((full) => contactsOf({ ...task, ...full }))
    }
    try {
      return (await revealed.current)[index]?.phone ?? ''
    } catch (err) {
      revealed.current = null
      throw err
    }
  }

  const doClaim = async () => {
    setError(null)
    try {
      await claim.mutateAsync(task.id)
      toast.success(t('calls.claimed'))
    } catch (err) {
      setError(hubErrorMessages(err)[0] ?? t('saveFailed'))
    }
  }

  const owner = !open
    ? null
    : mine
      ? t('calls.owner.you')
      : unassigned
        ? t('calls.owner.queue', { role: task.assigned_role ? t(`role.${task.assigned_role}`) : t('calls.owner.anyone') })
        : t('calls.owner.other')

  return (
    <li className="bg-white rounded-lg border border-border p-4 space-y-3" data-testid="call-task" aria-labelledby={titleId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={titleId} className="font-semibold" data-testid="call-task-student">{task.student_name ?? t('calls.noStudent')}</h3>
          <p className="text-sm text-muted-foreground" data-testid="call-task-reason">{task.reason || eventName(t, task.event_type)}</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {task.severity !== null && <SeverityChip severity={task.severity} />}
          {overdue && <span className="rounded-full border border-red-300 bg-red-50 text-red-900 px-2 py-0.5 text-xs font-medium" data-testid="call-task-overdue">{t('calls.overdue')}</span>}
          {!open && <span className="rounded-full border border-emerald-300 bg-emerald-50 text-emerald-900 px-2 py-0.5 text-xs font-medium">{t(`calls.status.${task.status}`)}</span>}
        </div>
      </div>

      <dl className="grid gap-1 text-sm sm:grid-cols-2">
        <div><dt className="inline text-muted-foreground">{t('calls.due')}: </dt><dd className="inline" data-testid="call-task-due">{fmt(task.due_at)}</dd></div>
        {owner && <div><dt className="sr-only">{t('calls.assignedTo')}</dt><dd>{owner}</dd></div>}
        {open && task.assigned_role === 'class_teacher' && (
          <div className="sm:col-span-2 text-muted-foreground" data-testid="call-task-escalation">{t('calls.escalation.classTeacher')}</div>
        )}
      </dl>

      {open && (
        <div className="space-y-2" data-testid="call-task-contacts">
          {contacts.length === 0 && <p className="text-sm text-muted-foreground">{t('calls.noPhone')}</p>}
          {contacts.map((c, i) => (
            <MaskedPhone key={`${c.phone}-${i}`} phone={c.phone ?? ''} name={c.name} relation={c.relation} reveal={() => revealPhone(i)} />
          ))}
        </div>
      )}

      {!open && (
        <div className="text-sm space-y-1" data-testid="call-task-result">
          {task.outcome && <p>{t('calls.resultOutcome', { outcome: t(`calls.apiOutcome.${task.outcome}`) })}</p>}
          {task.notes && <p className="text-muted-foreground">{task.notes}</p>}
          {task.completed_at && <p className="text-xs text-muted-foreground">{fmt(task.completed_at)}</p>}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {open && canAct && (
        <div className="flex flex-wrap gap-2">
          {unassigned && (
            <button type="button" className={buttonSecondary} disabled={claim.isPending} onClick={() => void doClaim()} data-testid="call-task-claim">
              {t('calls.claim')}
            </button>
          )}
          {(mine || unassigned || canReassign) && (
            <button type="button" className={buttonPrimary} onClick={() => onComplete(task)} data-testid="call-task-complete">
              {t('calls.completeButton')}
            </button>
          )}
          {canReassign && (
            <button type="button" className={buttonSecondary} onClick={() => onReassign(task)} data-testid="call-task-reassign">
              {t('calls.reassignButton')}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export function CallTasksPanel({ canReassign = false }: { canReassign?: boolean }) {
  const { t } = useTranslation('hub')
  const { user, readOnly } = useAuth()
  const { data, isLoading, isError, refetch, isFetching } = useCallTasks()
  const [filter, setFilter] = useState<TaskFilter>('open')
  const [completing, setCompleting] = useState<CallTask | null>(null)
  const [reassigning, setReassigning] = useState<CallTask | null>(null)
  const userId = user?.pk ?? null
  const all = data ?? []
  const shown = filterTasks(all, filter, userId)
  const canAct = !readOnly

  return (
    <section className="space-y-4" aria-labelledby="hub-calls-heading" data-testid="call-tasks-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="hub-calls-heading" className="text-lg font-semibold">{t('calls.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('calls.subtitle')}</p>
        </div>
        <button type="button" className={buttonSecondary} onClick={() => void refetch()} disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden /> {t('calls.refresh')}
        </button>
      </div>

      <div role="group" aria-label={t('calls.filterLabel')} className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            data-testid={`call-filter-${f}`}
            className={`min-h-[44px] sm:min-h-[36px] px-4 rounded-lg border text-sm font-medium ${filter === f ? 'bg-primary text-primary-foreground border-primary' : 'bg-white border-border hover:bg-muted'}`}
          >
            {t(`calls.filter.${f}`)} ({filterTasks(all, f, userId).length})
          </button>
        ))}
      </div>

      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('calls.loadError')} onRetry={() => void refetch()} />}
      {data && shown.length === 0 && (
        <p className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground" data-testid="call-tasks-empty">
          {t(`calls.empty.${filter}`)}
        </p>
      )}
      {shown.length > 0 && (
        <ul className="space-y-3">
          {shown.map((task) => (
            <CallTaskCard key={task.id} task={task} userId={userId} canAct={canAct} canReassign={canReassign && canAct} onComplete={setCompleting} onReassign={setReassigning} />
          ))}
        </ul>
      )}
      {completing && <CompleteTaskDialog task={completing} onClose={() => setCompleting(null)} />}
      {reassigning && <ReassignTaskDialog task={reassigning} onClose={() => setReassigning(null)} />}
    </section>
  )
}
