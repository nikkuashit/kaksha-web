import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useDecideLeave } from '@/hooks/useStudentLeave'
import { LEAVE_NOTE_MAX, serverLeaveMessage, type StudentLeaveRequest } from '@/services/api/studentLeaveApi'

interface Props {
  request: StudentLeaveRequest | null
  decision: 'approve' | 'reject'
  onClose: () => void
}

/** Approve / reject with an optional note for the parent; says what will happen. */
export function DecideDialog({ request, decision, onClose }: Props) {
  const { t } = useTranslation('studentLeave')
  const decide = useDecideLeave()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  if (!request) {return null}
  const approving = decision === 'approve'
  const name = request.student_name

  const submit = async () => {
    setError('')
    try {
      await decide.mutateAsync({ id: request.id, decision, note: note.trim() })
      toast.success(approving ? t('decide.approved') : t('decide.rejected'))
      setNote('')
      onClose()
    } catch (err) {
      setError(serverLeaveMessage(err) ?? t('decide.failed'))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o) {setNote(''); setError(''); onClose()} }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{approving ? t('decide.approveTitle') : t('decide.rejectTitle')}</DialogTitle>
          <DialogDescription>
            {approving ? t('decide.approveBody', { name }) : t('decide.rejectBody', { name })}
          </DialogDescription>
        </DialogHeader>
        <div>
          <label htmlFor="leave-decision-note" className="block text-sm font-medium mb-1">{t('decide.note')}</label>
          <textarea
            id="leave-decision-note" rows={3} maxLength={LEAVE_NOTE_MAX} value={note}
            placeholder={t('decide.notePlaceholder')} onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white"
          />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>{t('form.cancel')}</Button>
          <Button
            variant={approving ? 'default' : 'destructive'} disabled={decide.isPending}
            onClick={() => void submit()}
          >
            {approving ? t('decide.approve') : t('decide.reject')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
