import { schoolTodayIso } from '@/lib/locale'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  ENTRY_TYPES, SEVERITIES, STAFF_ENTRY_TYPES, conductErrorMessage,
  type BehaviourEntry, type BehaviourInput, type EntryType,
} from '@/services/api/conductApi'
import { useCreateBehaviour, useUpdateBehaviour } from '@/hooks/useConduct'
import { StudentPicker } from './StudentPicker'

const selectClass = 'w-full px-3 py-2 border border-border rounded-lg text-sm bg-white'

interface Props {
  /** Fixed student (student page). When absent a student picker is shown. */
  studentId?: string
  entry?: BehaviourEntry
  /** admin/counsellor see private notes and every type; teachers do not. */
  privileged: boolean
  onDone: () => void
}

export function BehaviourEntryForm({ studentId, entry, privileged, onDone }: Props) {
  const { t } = useTranslation('nav')
  const create = useCreateBehaviour()
  const update = useUpdateBehaviour()
  const types: readonly EntryType[] = privileged ? ENTRY_TYPES : STAFF_ENTRY_TYPES
  const today = schoolTodayIso()
  const [student, setStudent] = useState(entry?.student ?? studentId ?? '')
  const [v, setV] = useState({
    entry_type: (entry?.entry_type ?? 'discipline') as EntryType,
    severity: entry?.severity ?? 'low',
    occurred_on: entry?.occurred_on ?? today,
    title: entry?.title ?? '',
    description: entry?.description ?? '',
    follow_up: entry?.follow_up ?? '',
    follow_up_date: entry?.follow_up_date ?? '',
    follow_up_done: entry?.follow_up_done ?? false,
    visible_to_parents: entry?.visible_to_parents ?? false,
    private_notes: entry?.private_notes ?? '',
  })
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((p) => ({ ...p, [k]: val }))
  const busy = create.isPending || update.isPending

  const submit = async () => {
    if (!student) {
      toast.error(t('wellbeing.behaviour.studentRequired'))
      return
    }
    if (!v.title.trim()) {
      toast.error(t('wellbeing.behaviour.titleRequired'))
      return
    }
    const body: BehaviourInput = {
      student, entry_type: v.entry_type, severity: v.entry_type === 'achievement' ? '' : v.severity,
      occurred_on: v.occurred_on, title: v.title.trim(), description: v.description,
      follow_up: v.follow_up, follow_up_date: v.follow_up_date || null,
      follow_up_done: v.follow_up_done, visible_to_parents: v.visible_to_parents,
    }
    if (privileged) {body.private_notes = v.private_notes}
    try {
      if (entry) {
        await update.mutateAsync({ id: entry.id, body })
      } else {
        await create.mutateAsync(body)
      }
      toast.success(t('wellbeing.behaviour.saved'))
      onDone()
    } catch (e) {
      toast.error(conductErrorMessage(e))
    }
  }

  return (
    <form
      className="space-y-3 rounded-lg border border-border bg-white p-4"
      onSubmit={(e) => { e.preventDefault(); void submit() }}
      aria-label={t('wellbeing.behaviour.add')}
    >
      {!studentId && !entry && (
        <div>
          <label className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.student')}</label>
          <StudentPicker value={student} onChange={setStudent} />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="bh-type" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.type')}</label>
          <select id="bh-type" className={selectClass} value={v.entry_type}
            onChange={(e) => set('entry_type', e.target.value as EntryType)}>
            {types.map((x) => <option key={x} value={x}>{t(`wellbeing.behaviour.type_${x}`)}</option>)}
          </select>
        </div>
        {v.entry_type !== 'achievement' && (
          <div>
            <label htmlFor="bh-sev" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.severity')}</label>
            <select id="bh-sev" className={selectClass} value={v.severity}
              onChange={(e) => set('severity', e.target.value as typeof v.severity)}>
              {SEVERITIES.map((x) => <option key={x} value={x}>{t(`wellbeing.behaviour.severity_${x}`)}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="bh-date" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.date')}</label>
          <Input id="bh-date" type="date" max={today} value={v.occurred_on} onChange={(e) => set('occurred_on', e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="bh-title" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.entryTitle')}</label>
        <Input id="bh-title" maxLength={150} value={v.title} onChange={(e) => set('title', e.target.value)} />
      </div>
      <div>
        <label htmlFor="bh-desc" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.description')}</label>
        <Textarea id="bh-desc" maxLength={4000} value={v.description} onChange={(e) => set('description', e.target.value)} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
        <div>
          <label htmlFor="bh-fu" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.followUp')}</label>
          <Input id="bh-fu" maxLength={500} value={v.follow_up} onChange={(e) => set('follow_up', e.target.value)} />
        </div>
        <div>
          <label htmlFor="bh-fud" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.followUpDate')}</label>
          <Input id="bh-fud" type="date" value={v.follow_up_date} onChange={(e) => set('follow_up_date', e.target.value)} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={v.follow_up_done} onChange={(e) => set('follow_up_done', e.target.checked)} />
        {t('wellbeing.behaviour.followUpDone')}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={v.visible_to_parents} onChange={(e) => set('visible_to_parents', e.target.checked)} />
        {t('wellbeing.behaviour.visibleToParents')}
      </label>
      {privileged && (
        <div>
          <label htmlFor="bh-priv" className="block text-sm font-medium mb-1">{t('wellbeing.behaviour.privateNotes')}</label>
          <Textarea id="bh-priv" maxLength={4000} value={v.private_notes} onChange={(e) => set('private_notes', e.target.value)} />
        </div>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{t('wellbeing.behaviour.save')}</Button>
        <Button type="button" variant="outline" onClick={onDone}>{t('wellbeing.behaviour.cancel')}</Button>
      </div>
    </form>
  )
}
