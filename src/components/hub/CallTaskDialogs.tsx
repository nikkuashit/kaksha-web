import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Modal } from '../groups/Modal'
import { useCallTaskActions } from '../../hooks/useHub'
import { authService } from '../../services/api/authService'
import { hubErrorMessages, type CallTask } from '../../services/api/hubApi'
import { UI_OUTCOMES, toApiCompletion, type UiOutcome } from '../../lib/hubCallTasks'
import { ErrorList } from './hubUi'
import { buttonPrimary, buttonSecondary, inputClass } from './hubHelpers'
import { dynamicKey } from '@/lib/dynamicKey'

export function CompleteTaskDialog({ task, onClose }: { task: CallTask; onClose: () => void }) {
  const { t } = useTranslation('hub')
  const { complete } = useCallTaskActions()
  const [outcome, setOutcome] = useState<UiOutcome>('reached')
  const [notes, setNotes] = useState('')
  const [touched, setTouched] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const missing = notes.trim() === ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (missing) {return}
    setErrors([])
    try {
      await complete.mutateAsync({ id: task.id, ...toApiCompletion(outcome, notes) })
      toast.success(t('calls.completed'))
      onClose()
    } catch (err) {
      setErrors(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])
    }
  }

  return (
    <Modal title={t('calls.complete.title')} description={t('calls.complete.description', { name: task.student_name ?? '' })} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="call-outcome" className="block text-sm font-medium mb-1">{t('calls.complete.outcome')}</label>
          <select id="call-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as UiOutcome)} className={inputClass}>
            {UI_OUTCOMES.map((o) => <option key={o} value={o}>{t(`calls.outcome.${o}`)}</option>)}
          </select>
          {outcome === 'reached' && <p className="text-xs text-muted-foreground mt-1">{t('calls.complete.reachedNote')}</p>}
          {(outcome === 'no_answer' || outcome === 'wrong_number') && <p className="text-xs text-muted-foreground mt-1">{t('calls.complete.unreachableNote')}</p>}
        </div>
        <div>
          <label htmlFor="call-notes" className="block text-sm font-medium mb-1">{t('calls.complete.notes')} <span aria-hidden className="text-red-600">*</span></label>
          <textarea
            id="call-notes"
            rows={4}
            value={notes}
            required
            aria-required="true"
            aria-invalid={touched && missing}
            aria-describedby={touched && missing ? 'call-notes-err' : undefined}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm"
          />
          {touched && missing && <p id="call-notes-err" role="alert" className="text-xs text-destructive mt-1">{t('calls.complete.notesRequired')}</p>}
        </div>
        <ErrorList messages={errors} />
        <div className="flex justify-end gap-2">
          <button type="button" className={buttonSecondary} onClick={onClose}>{t('cancel')}</button>
          <button type="submit" className={buttonPrimary} disabled={complete.isPending} data-testid="call-complete-submit">
            {complete.isPending ? t('saving') : t('calls.complete.submit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const ASSIGNABLE = ['school_admin', 'school_staff', 'accountant', 'clerk']

export function ReassignTaskDialog({ task, onClose }: { task: CallTask; onClose: () => void }) {
  const { t } = useTranslation('hub')
  const { reassign } = useCallTaskActions()
  const [userId, setUserId] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const users = useQuery({
    queryKey: ['hub', 'staff-users'],
    retry: false,
    queryFn: async () => {
      const data = await authService.getUsers({ page_size: 200, is_active: true })
      const list = Array.isArray(data) ? data : data.results
      return list.filter((u) => ASSIGNABLE.includes(u.role))
    },
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!userId) {return}
    setErrors([])
    try {
      await reassign.mutateAsync({ id: task.id, userId: Number(userId) })
      toast.success(t('calls.reassigned'))
      onClose()
    } catch (err) {
      setErrors(hubErrorMessages(err).length ? hubErrorMessages(err) : [t('saveFailed')])
    }
  }

  return (
    <Modal title={t('calls.reassign.title')} description={t('calls.reassign.description')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <div>
          <label htmlFor="reassign-user" className="block text-sm font-medium mb-1">{t('calls.reassign.who')}</label>
          <select id="reassign-user" value={userId} onChange={(e) => setUserId(e.target.value)} className={inputClass} disabled={users.isLoading}>
            <option value="">{users.isLoading ? t('loading') : t('calls.reassign.choose')}</option>
            {(users.data ?? []).map((u) => (
              <option key={u.pk} value={u.pk}>{`${u.first_name} ${u.last_name}`.trim() || u.username} ({t(dynamicKey(`role.user.${u.role}`))})</option>
            ))}
          </select>
          {users.isError && <p role="alert" className="text-xs text-destructive mt-1">{t('calls.reassign.loadError')}</p>}
        </div>
        <ErrorList messages={errors} />
        <div className="flex justify-end gap-2">
          <button type="button" className={buttonSecondary} onClick={onClose}>{t('cancel')}</button>
          <button type="submit" className={buttonPrimary} disabled={!userId || reassign.isPending} data-testid="call-reassign-submit">
            {reassign.isPending ? t('saving') : t('calls.reassign.submit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
