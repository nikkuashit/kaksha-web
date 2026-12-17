import { useEffect, useState } from 'react'
import { CalendarOff, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { useCancelLeave, useLeaveRequests } from '@/hooks/useStudentLeave'
import { useMyChildren } from '@/hooks/useParentDashboard'
import { LEAVE_STATUSES } from '@/services/api/studentLeaveApi'
import { ApplyLeaveDialog } from './ApplyLeaveDialog'
import { LeavePager } from './LeavePager'
import { LeaveRequestCard } from './LeaveRequestCard'

const field = 'px-3 py-2 min-h-[44px] border border-border rounded-lg text-sm bg-white'

/** Parent: pick a child, see their leave requests, apply, cancel. */
export function ParentLeavePage({ initialChildId }: { initialChildId?: string }) {
  const { t } = useTranslation('studentLeave')
  const { readOnly } = useAuth()
  const kids = useMyChildren()
  const children = kids.data?.children ?? []
  const [childId, setChildId] = useState(initialChildId ?? '')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [applying, setApplying] = useState(false)
  const cancel = useCancelLeave()
  const { confirm, dialog } = useConfirm()

  // Only ever show one of the parent's own children
  useEffect(() => {
    if (!children.length) {return}
    if (!children.some((c) => c.id === childId)) {setChildId(children[0].id)}
  }, [children, childId])
  useEffect(() => setPage(1), [childId, status])

  const enabled = !!childId && children.some((c) => c.id === childId)
  const list = useLeaveRequests({ student: childId || undefined, status: status || undefined, page, page_size: 20 }, enabled)

  const onCancel = async (id: string) => {
    const ok = await confirm({
      title: t('parent.cancelTitle'), description: t('parent.cancelBody'),
      confirmLabel: t('parent.cancelConfirm'), cancelLabel: t('parent.keep'), destructive: true,
    })
    if (!ok) {return}
    try {
      await cancel.mutateAsync(id)
      toast.success(t('parent.cancelled'))
    } catch {
      toast.error(t('parent.cancelFailed'))
    }
  }

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{t('parent.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('parent.subtitle')}</p>
      </div>
      {!readOnly && children.length > 0 && (
        <Button onClick={() => setApplying(true)} className="min-h-[44px]">
          <Plus className="w-4 h-4" aria-hidden /> {t('parent.apply')}
        </Button>
      )}
    </div>
  )

  if (kids.isLoading) {
    return <div className="space-y-4">{header}<SkeletonCard /></div>
  }
  if (kids.isError) {
    return (
      <ErrorState
        title={t('parent.loadError')} description={t('parent.loadErrorBody')} retryLabel={t('parent.retry')}
        onRetry={() => void kids.refetch()}
      />
    )
  }
  if (children.length === 0) {
    return (
      <div className="space-y-4">
        {header}
        <div className="py-12 text-center">
          <CalendarOff className="mx-auto h-10 w-10 text-gray-400" aria-hidden />
          <p className="mt-3 font-medium">{t('parent.noChildren')}</p>
          <p className="text-sm text-muted-foreground">{t('parent.noChildrenBody')}</p>
        </div>
      </div>
    )
  }

  const rows = list.data?.results ?? []
  return (
    <div className="space-y-4">
      {header}
      {readOnly && <p className="rounded-md bg-muted px-3 py-2 text-sm">{t('parent.readOnly')}</p>}
      <div className="flex flex-wrap gap-3">
        {children.length > 1 && (
          <div>
            <label htmlFor="leave-child-picker" className="block text-xs font-medium mb-1">{t('parent.childPicker')}</label>
            <select id="leave-child-picker" className={field} value={childId} onChange={(e) => setChildId(e.target.value)}>
              {children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="leave-status-filter" className="block text-xs font-medium mb-1">{t('parent.filter.label')}</label>
          <select id="leave-status-filter" className={field} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t('parent.filter.all')}</option>
            {LEAVE_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
        </div>
      </div>

      {list.isLoading && enabled ? (
        <SkeletonCard />
      ) : list.isError ? (
        <ErrorState
          title={t('parent.loadError')} description={t('parent.loadErrorBody')} retryLabel={t('parent.retry')}
          onRetry={() => void list.refetch()}
        />
      ) : rows.length === 0 ? (
        <div className="py-12 text-center" data-testid="leave-empty">
          <CalendarOff className="mx-auto h-10 w-10 text-gray-400" aria-hidden />
          <p className="mt-3 font-medium">{t('parent.empty')}</p>
          <p className="text-sm text-muted-foreground">{t('parent.emptyBody')}</p>
        </div>
      ) : (
        <>
          <ul className="space-y-3" aria-label={t('parent.title')}>
            {rows.map((r) => (
              <LeaveRequestCard
                key={r.id}
                request={r}
                actions={
                  r.can_cancel && !readOnly ? (
                    <Button
                      variant="outline" size="sm" className="min-h-[44px] sm:min-h-0"
                      disabled={cancel.isPending} onClick={() => void onCancel(r.id)}
                    >
                      {t('parent.cancel')}
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </ul>
          <LeavePager page={page} count={list.data?.count ?? 0} pageSize={20} onPage={setPage} />
        </>
      )}

      <ApplyLeaveDialog open={applying} onOpenChange={setApplying} defaultChildId={childId} kids={children.map((c) => ({ id: c.id, name: c.name }))} />
      {dialog}
    </div>
  )
}
