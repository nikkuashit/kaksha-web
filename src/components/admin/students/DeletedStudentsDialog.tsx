/** Admin view of soft-deleted students with a restore button. */
import { intlLocale } from '@/lib/locale'
import { toast } from 'sonner'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { ListSkeleton } from '@/components/ui/loading-skeleton'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useDeletedStudents, useRestoreStudent } from '@/hooks/useStudentAlerts'
import { guardianErrorMessage } from '@/services/api/guardiansApi'

interface Props {
  open: boolean
  onClose: () => void
  /** Called after a restore so the caller can refresh its list */
  onRestored?: () => void
}

export function DeletedStudentsDialog({ open, onClose, onRestored }: Props) {
  const { data = [], isLoading, isError, refetch } = useDeletedStudents(open)
  const restore = useRestoreStudent()

  const doRestore = async (id: string, name: string) => {
    try {
      await restore.mutateAsync(id)
      toast.success(`${name} restored.`)
      onRestored?.()
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Deleted students</DialogTitle>
          <DialogDescription>
            Deleted students are hidden everywhere and their parents lose access. Fees, attendance and marks are kept.
            Restoring does not re-issue an ID card.
          </DialogDescription>
        </DialogHeader>
        {isLoading && <ListSkeleton items={3} />}
        {isError && <ErrorState title="Could not load deleted students" onRetry={() => refetch()} />}
        {!isLoading && !isError && data.length === 0 && <EmptyState title="No deleted students" />}
        <ul className="divide-y divide-border">
          {data.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">{s.first_name} {s.last_name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.admission_number}
                  {s.deleted_at ? `, deleted ${new Date(s.deleted_at).toLocaleDateString(intlLocale())}` : ''}
                </p>
              </div>
              <Button size="sm" variant="outline" disabled={restore.isPending} onClick={() => doRestore(s.id, `${s.first_name} ${s.last_name}`)}>
                <RotateCcw className="w-4 h-4" /> Restore
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
