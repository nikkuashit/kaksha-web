import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Lock, Pencil, Share2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { useDeleteBehaviour, useBehaviourEntries } from '@/hooks/useConduct'
import { conductErrorMessage, type BehaviourEntry, type BehaviourFilters } from '@/services/api/conductApi'
import { BehaviourEntryForm } from './BehaviourEntryForm'

const sevClass: Record<string, string> = {
  high: 'bg-red-100 text-red-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-slate-100 text-slate-700',
}

function EntryRow({ entry, privileged, showStudent, onEdit }: {
  entry: BehaviourEntry
  privileged: boolean
  showStudent: boolean
  onEdit: () => void
}) {
  const { t } = useTranslation('nav')
  const del = useDeleteBehaviour()
  const { confirm, dialog } = useConfirm()
  const remove = async () => {
    const ok = await confirm({
      title: t('wellbeing.behaviour.delete'),
      description: t('wellbeing.behaviour.deleteConfirm'),
      destructive: true,
    })
    if (!ok) {return}
    try {
      await del.mutateAsync(entry.id)
      toast.success(t('wellbeing.behaviour.deleted'))
    } catch (e) {
      toast.error(conductErrorMessage(e))
    }
  }
  return (
    <li className="py-3 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs rounded-full bg-primary/10 text-primary px-2 py-0.5">
          {t(`wellbeing.behaviour.type_${entry.entry_type}`)}
        </span>
        {entry.severity && (
          <span className={`text-xs rounded-full px-2 py-0.5 ${sevClass[entry.severity] ?? ''}`}>
            {t(`wellbeing.behaviour.severity_${entry.severity}`)}
          </span>
        )}
        {entry.visible_to_parents ? (
          <span className="inline-flex items-center gap-1 text-xs text-green-700"><Share2 className="w-3 h-3" aria-hidden="true" />{t('wellbeing.behaviour.sharedBadge')}</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock className="w-3 h-3" aria-hidden="true" />{t('wellbeing.behaviour.privateBadge')}</span>
        )}
        <span className="text-xs text-muted-foreground ml-auto">{entry.occurred_on}</span>
      </div>
      <p className="font-medium">
        {showStudent && <span className="text-muted-foreground">{entry.student_name}: </span>}
        {entry.title}
      </p>
      {entry.description && <p className="text-sm whitespace-pre-line">{entry.description}</p>}
      {entry.follow_up && (
        <p className="text-sm text-muted-foreground">
          {t('wellbeing.behaviour.followUp')}: {entry.follow_up}
          {entry.follow_up_date ? ` (${entry.follow_up_date})` : ''}
          {entry.follow_up_done ? ` - ${t('wellbeing.behaviour.followUpDone')}` : ''}
        </p>
      )}
      {privileged && entry.private_notes && (
        <p className="text-sm rounded bg-amber-50 border border-amber-200 p-2 whitespace-pre-line">
          <strong>{t('wellbeing.behaviour.privateBadge')}:</strong> {entry.private_notes}
        </p>
      )}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{t('wellbeing.behaviour.author')}: {entry.author_name || '-'}</span>
        {entry.can_edit && (
          <span className="ml-auto flex gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label={`${t('wellbeing.behaviour.edit')} ${entry.title}`} onClick={onEdit}>
              <Pencil className="w-4 h-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label={`${t('wellbeing.behaviour.delete')} ${entry.title}`} onClick={() => void remove()}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </span>
        )}
      </div>
      {dialog}
    </li>
  )
}

interface Props {
  filters: BehaviourFilters
  privileged: boolean
  showStudent?: boolean
}

/** The entries for the given filters, with inline edit and soft delete. */
export function BehaviourList({ filters, privileged, showStudent = false }: Props) {
  const { t } = useTranslation('nav')
  const { data, isLoading, isError, refetch } = useBehaviourEntries(filters)
  const [editing, setEditing] = useState<string | null>(null)
  if (isLoading) {return <SkeletonCard />}
  if (isError || !data) {
    return <ErrorState title={t('wellbeing.behaviour.loadError')} description="" onRetry={() => refetch()} />
  }
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">{t('wellbeing.behaviour.empty')}</p>
  }
  return (
    <ul className="divide-y divide-border">
      {data.map((e) =>
        editing === e.id ? (
          <li key={e.id} className="py-3">
            <BehaviourEntryForm entry={e} privileged={privileged} onDone={() => setEditing(null)} />
          </li>
        ) : (
          <EntryRow key={e.id} entry={e} privileged={privileged} showStudent={showStudent} onEdit={() => setEditing(e.id)} />
        ),
      )}
    </ul>
  )
}
