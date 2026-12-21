import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useApplyLeave } from '@/hooks/useStudentLeave'
import {
  LEAVE_ATTACHMENT_ACCEPT, LEAVE_ATTACHMENT_MAX_MB, LEAVE_MAX_PAST_DAYS, LEAVE_MAX_SPAN_DAYS, LEAVE_REASON_MAX,
  LEAVE_REASON_TYPES, checkLeaveAttachment, inclusiveDays, serverLeaveMessage,
  type LeaveReasonType, type LeaveSession,
} from '@/services/api/studentLeaveApi'
import { addDaysIso, todayIso } from './leaveFormat'

const field = 'w-full px-3 py-2 min-h-[44px] border border-border rounded-lg text-sm bg-white'

export interface LeaveChild {
  id: string
  name: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  kids: LeaveChild[]
  defaultChildId?: string
}

export function ApplyLeaveDialog({ open, onOpenChange, kids, defaultChildId }: Props) {
  const { t } = useTranslation('studentLeave')
  const apply = useApplyLeave()
  const fileRef = useRef<HTMLInputElement>(null)
  const [child, setChild] = useState(defaultChildId ?? kids[0]?.id ?? '')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [halfDay, setHalfDay] = useState(false)
  const [session, setSession] = useState<LeaveSession | ''>('')
  const [reasonType, setReasonType] = useState<LeaveReasonType>('sick')
  const [reason, setReason] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [error, setError] = useState('')

  // A fresh form each time the dialog opens
  useEffect(() => {
    if (!open) {return}
    setChild(defaultChildId && kids.some((k) => k.id === defaultChildId) ? defaultChildId : kids[0]?.id ?? '')
    setFrom('')
    setTo('')
    setHalfDay(false)
    setSession('')
    setReasonType('sick')
    setReason('')
    setFile(null)
    setFileError('')
    setError('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const today = todayIso()
  const singleDay = !!from && (to === from || !to)

  const onFromChange = (v: string) => {
    setFrom(v)
    const nextTo = !to || to < v ? v : to
    setTo(nextTo)
    if (nextTo !== v) {
      setHalfDay(false)
      setSession('')
    }
  }

  const onFile = (f: File | null) => {
    setFileError('')
    if (!f) {
      setFile(null)
      return
    }
    const problem = checkLeaveAttachment(f)
    if (problem) {
      setFile(null)
      setFileError(problem === 'type' ? t('form.attachmentType') : t('form.attachmentSize', { mb: LEAVE_ATTACHMENT_MAX_MB }))
      if (fileRef.current) {fileRef.current.value = ''}
      return
    }
    setFile(f)
  }

  const validate = (): string => {
    if (!child) {return t('form.errors.child')}
    if (!from || !to) {return t('form.errors.dates')}
    if (to < from) {return t('form.errors.order')}
    if (from < addDaysIso(today, -LEAVE_MAX_PAST_DAYS)) {return t('form.errors.past', { max: LEAVE_MAX_PAST_DAYS })}
    if (inclusiveDays(from, to) > LEAVE_MAX_SPAN_DAYS) {return t('form.errors.span', { max: LEAVE_MAX_SPAN_DAYS })}
    if (halfDay && !session) {return t('form.errors.session')}
    if (reasonType === 'other' && !reason.trim()) {return t('form.errors.reason')}
    return ''
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const problem = validate()
    setError(problem)
    if (problem) {return}
    try {
      const res = await apply.mutateAsync({
        student: child, from_date: from, to_date: to, reason_type: reasonType, reason: reason.trim(),
        half_day: halfDay, session: halfDay ? session : '', attachment: file,
      })
      toast.success(res.merged ? t('form.alreadyHad') : t('form.sent'))
      onOpenChange(false)
    } catch (err) {
      setError(serverLeaveMessage(err) ?? t('form.failed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('form.title')}</DialogTitle>
          <DialogDescription>{t('form.description')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {kids.length > 1 && (
            <div>
              <label htmlFor="leave-child" className="block text-sm font-medium mb-1">{t('parent.child')}</label>
              <select id="leave-child" className={field} value={child} onChange={(e) => setChild(e.target.value)}>
                {kids.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </div>
          )}
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">{t('form.range')}</legend>
            <div>
              <label htmlFor="leave-from" className="block text-sm font-medium mb-1">{t('form.from')}</label>
              <input
                id="leave-from" type="date" className={field} value={from} required
                min={addDaysIso(today, -LEAVE_MAX_PAST_DAYS)} onChange={(e) => onFromChange(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="leave-to" className="block text-sm font-medium mb-1">{t('form.to')}</label>
              <input
                id="leave-to" type="date" className={field} value={to} required
                min={from || addDaysIso(today, -LEAVE_MAX_PAST_DAYS)}
                max={from ? addDaysIso(from, LEAVE_MAX_SPAN_DAYS - 1) : undefined}
                onChange={(e) => {
                  setTo(e.target.value)
                  if (e.target.value !== from) {
                    setHalfDay(false)
                    setSession('')
                  }
                }}
              />
            </div>
          </fieldset>
          <div>
            <label className="flex items-center gap-2 text-sm min-h-[44px]">
              <input
                type="checkbox" checked={halfDay} disabled={!singleDay}
                onChange={(e) => {
                  setHalfDay(e.target.checked)
                  if (!e.target.checked) {setSession('')}
                }}
              />
              {t('form.halfDay')}
            </label>
            <p className="text-xs text-muted-foreground">{t('form.halfDayHelp')}</p>
            {halfDay && (
              <div className="mt-2">
                <label htmlFor="leave-session" className="block text-sm font-medium mb-1">{t('form.session')}</label>
                <select
                  id="leave-session" className={field} value={session}
                  onChange={(e) => setSession(e.target.value as LeaveSession)}
                >
                  <option value="">-</option>
                  <option value="morning">{t('session.morning')}</option>
                  <option value="afternoon">{t('session.afternoon')}</option>
                </select>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="leave-reason-type" className="block text-sm font-medium mb-1">{t('form.reasonType')}</label>
            <select
              id="leave-reason-type" className={field} value={reasonType}
              onChange={(e) => setReasonType(e.target.value as LeaveReasonType)}
            >
              {LEAVE_REASON_TYPES.map((r) => <option key={r} value={r}>{t(`reason.${r}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="leave-reason" className="block text-sm font-medium mb-1">
              {reasonType === 'other' ? t('form.reasonNoteRequired') : t('form.reasonNote')}
            </label>
            <textarea
              id="leave-reason" className={`${field} min-h-[88px]`} rows={3} maxLength={LEAVE_REASON_MAX}
              value={reason} placeholder={t('form.reasonPlaceholder')} onChange={(e) => setReason(e.target.value)}
              aria-describedby="leave-reason-count"
            />
            <p id="leave-reason-count" className="text-xs text-muted-foreground">
              {t('form.charsLeft', { count: LEAVE_REASON_MAX - reason.length })}
            </p>
          </div>
          <div>
            <label htmlFor="leave-file" className="block text-sm font-medium mb-1">{t('form.attachment')}</label>
            <input
              id="leave-file" ref={fileRef} type="file" accept={LEAVE_ATTACHMENT_ACCEPT} className="block w-full text-sm"
              aria-describedby="leave-file-help"
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            />
            <p id="leave-file-help" className="text-xs text-muted-foreground">
              {t('form.attachmentHelp', { mb: LEAVE_ATTACHMENT_MAX_MB })}
            </p>
            {file && (
              <p className="mt-1 text-sm flex items-center gap-2">
                <span className="truncate">{file.name}</span>
                <button
                  type="button" className="text-blue-700 underline min-h-[44px]"
                  onClick={() => {
                    setFile(null)
                    if (fileRef.current) {fileRef.current.value = ''}
                  }}
                >
                  {t('form.attachmentRemove')}
                </button>
              </p>
            )}
            {fileError && <p role="alert" className="text-sm text-red-700">{fileError}</p>}
          </div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('form.cancel')}</Button>
            <Button type="submit" disabled={apply.isPending}>
              {apply.isPending ? t('form.sending') : t('form.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
