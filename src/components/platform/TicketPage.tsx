/** Company console > one ticket: the conversation, a reply or internal note box, and status, priority and owner. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, platformApi, TICKET_PRIORITIES, TICKET_STATUSES, type TicketDetail } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const KEY = (id: string) => ['platform', 'ticket', id] as const
const BUBBLE: Record<string, string> = { school: 'bg-white border-border', staff: 'bg-primary/5 border-primary/20', note: 'bg-amber-50 border-amber-300' }

export function TicketPage({ id }: { id: string }) {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const writable = can(me, 'tickets.write')
  const { data: ticket, isError } = useQuery({ queryKey: KEY(id), queryFn: () => platformApi.ticket(id), retry: false })
  const { data: people } = useQuery({ queryKey: ['platform', 'assignees'], queryFn: () => platformApi.assignees(), retry: false })
  const [text, setText] = useState('')
  const [kind, setKind] = useState<'reply' | 'note'>('reply')
  const [problem, setProblem] = useState<string | null>(null)

  const refresh = (next: TicketDetail) => { qc.setQueryData(KEY(id), next); void qc.invalidateQueries({ queryKey: ['platform', 'tickets'] }) }
  const update = useMutation({
    mutationFn: (body: Parameters<typeof platformApi.updateTicket>[1]) => platformApi.updateTicket(Number(id), body),
    onSuccess: (next) => { toast.success(t('tickets.saved')); refresh(next) },
    onError: (err) => toast.error(serverMessage(err) ?? t('tickets.failed')),
  })
  const send = useMutation({
    mutationFn: () => platformApi.addTicketMessage(Number(id), text, kind),
    onSuccess: (next) => { setProblem(null); setText(''); refresh(next) },
    onError: (err) => setProblem(serverMessage(err) ?? t('tickets.failed')),
  })

  if (isError) {
    return <ErrorLine message={t('tickets.loadError')} />
  }
  if (!ticket) {
    return <p className="text-sm text-muted-foreground">{t('school.loading')}</p>
  }
  return (
    <div className="space-y-5">
      <PageHeader title={`${ticket.number} · ${ticket.subject}`} subtitle={`${ticket.school} · ${ticket.requester} · ${ticket.requester_email}`}
        actions={<Link to="/platform/tickets" className={ghost}>{t('tickets.back')}</Link>} />
      {ticket.overdue && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">{t('tickets.overdueNote')}</p>}

      <div className={`${card} grid gap-3 sm:grid-cols-3`}>
        <Field id="tp-status" label={t('tickets.filters.status')}>
          <select id="tp-status" className={inputClass} value={ticket.status} disabled={!writable || update.isPending} onChange={(e) => update.mutate({ status: e.target.value as TicketDetail['status'] })}>
            {TICKET_STATUSES.map((s) => <option key={s} value={s}>{t(`tickets.status.${s}`)}</option>)}
          </select>
        </Field>
        <Field id="tp-priority" label={t('tickets.filters.priority')}>
          <select id="tp-priority" className={inputClass} value={ticket.priority} disabled={!writable || update.isPending} onChange={(e) => update.mutate({ priority: e.target.value as TicketDetail['priority'] })}>
            {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{t(`tickets.priority.${p}`)}</option>)}
          </select>
        </Field>
        <Field id="tp-assignee" label={t('tickets.filters.assignee')}>
          <select id="tp-assignee" className={inputClass} value={ticket.assignee ?? ''} disabled={!writable || update.isPending} onChange={(e) => update.mutate({ assignee: e.target.value || null })}>
            <option value="">{t('tickets.unassigned')}</option>
            {(people?.results ?? []).map((p) => <option key={p.username} value={p.username}>{p.name}</option>)}
          </select>
        </Field>
      </div>

      <ul className="space-y-3" aria-label={t('tickets.thread')}>
        {ticket.messages.map((m) => (
          <li key={m.id} data-testid={`msg-${m.kind}`} className={`rounded-xl border p-4 ${BUBBLE[m.kind]}`}>
            <p className="text-xs text-muted-foreground">
              {m.kind === 'note' ? t('tickets.noteBy', { name: m.author }) : m.author} · {new Date(m.created_at).toLocaleString(i18n.language)}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{m.body}</p>
          </li>
        ))}
      </ul>

      {writable && (
        <form className={`${card} space-y-3`} onSubmit={(e) => { e.preventDefault(); setProblem(null); send.mutate() }}>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name="kind" checked={kind === 'reply'} onChange={() => setKind('reply')} />{t('tickets.reply')}</label>
            <label className="flex items-center gap-2"><input type="radio" name="kind" checked={kind === 'note'} onChange={() => setKind('note')} />{t('tickets.note')}</label>
          </div>
          <label htmlFor="tp-body" className="sr-only">{kind === 'reply' ? t('tickets.reply') : t('tickets.note')}</label>
          <textarea id="tp-body" rows={4} className={inputClass} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={kind === 'reply' ? t('tickets.replyHelp') : t('tickets.noteHelp')} />
          <ErrorLine message={problem} />
          <button type="submit" className={primary} disabled={send.isPending || !text.trim()}>
            {send.isPending ? t('tickets.sending') : kind === 'reply' ? t('tickets.sendReply') : t('tickets.saveNote')}
          </button>
        </form>
      )}
    </div>
  )
}
