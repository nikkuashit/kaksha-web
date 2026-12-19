/** School console > Help and support: a school administrator's requests to Kaksha support. */
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CATEGORIES, supportApi, type SupportTicket } from '../../services/api/supportApi'
import { serverMessage } from '../identity/serverMessage'

const LIST = ['support', 'tickets'] as const
const input = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const ghost = 'rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

function NewRequest({ onDone, onCancel }: { onDone: (t: SupportTicket) => void; onCancel: () => void }) {
  const { t } = useTranslation('support')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState('question')
  const [problem, setProblem] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: () => supportApi.create({ subject: subject.trim(), body: body.trim(), category }),
    onSuccess: (ticket) => { toast.success(t('form.sent')); onDone(ticket) },
    onError: (err) => setProblem(serverMessage(err) ?? t('thread.failed')),
  })
  const submit = (e: FormEvent) => { e.preventDefault(); setProblem(null); create.mutate() }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-white p-5">
      <div className="space-y-1">
        <label htmlFor="sp-subject" className="block text-sm font-medium">{t('form.subject')}</label>
        <input id="sp-subject" className={input} maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="space-y-1">
        <label htmlFor="sp-category" className="block text-sm font-medium">{t('form.category')}</label>
        <select id="sp-category" className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="sp-body" className="block text-sm font-medium">{t('form.body')}</label>
        <textarea id="sp-body" rows={5} className={input} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending || !subject.trim() || !body.trim()}>{create.isPending ? t('form.sending') : t('form.send')}</button>
        <button type="button" className={ghost} onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  )
}

function Thread({ id, onBack }: { id: number; onBack: () => void }) {
  const { t, i18n } = useTranslation('support')
  const qc = useQueryClient()
  const { data: ticket } = useQuery({ queryKey: ['support', 'ticket', id], queryFn: () => supportApi.get(id), retry: false })
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const send = useMutation({
    mutationFn: () => supportApi.reply(id, text.trim()),
    onSuccess: (next) => { setText(''); setProblem(null); qc.setQueryData(['support', 'ticket', id], next); void qc.invalidateQueries({ queryKey: LIST }) },
    onError: (err) => setProblem(serverMessage(err) ?? t('thread.failed')),
  })
  if (!ticket) {
    return null
  }
  return (
    <div className="space-y-4">
      <button type="button" className={ghost} onClick={onBack}>{t('back')}</button>
      <h2 className="text-lg font-semibold text-foreground">{ticket.number} · {ticket.subject}</h2>
      <p className="text-sm text-muted-foreground">{t(`status.${ticket.status}`)}</p>
      <ul className="space-y-3">
        {(ticket.messages ?? []).map((m) => (
          <li key={m.id} data-testid={`sp-msg-${m.kind}`} className={`rounded-xl border p-4 ${m.kind === 'staff' ? 'border-primary/20 bg-primary/5' : 'border-border bg-white'}`}>
            <p className="text-xs text-muted-foreground">{m.kind === 'staff' ? t('thread.support') : t('thread.you')} · {new Date(m.created_at).toLocaleString(i18n.language)}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
          </li>
        ))}
      </ul>
      {ticket.status === 'closed' ? <p className="text-sm text-muted-foreground">{t('thread.closed')}</p> : (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setProblem(null); send.mutate() }}>
          <label htmlFor="sp-reply" className="block text-sm font-medium">{t('thread.reply')}</label>
          <textarea id="sp-reply" rows={3} className={input} value={text} onChange={(e) => setText(e.target.value)} />
          {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
          <button type="submit" className={primary} disabled={send.isPending || !text.trim()}>{send.isPending ? t('thread.sending') : t('thread.send')}</button>
        </form>
      )}
    </div>
  )
}

export function SupportPage() {
  const { t, i18n } = useTranslation('support')
  const qc = useQueryClient()
  const { data, isError } = useQuery({ queryKey: LIST, queryFn: () => supportApi.list(), retry: false })
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<number | null>(null)

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        {!adding && open === null && <button type="button" className={primary} onClick={() => setAdding(true)}>{t('new')}</button>}
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('loadError')}</p>}
      {adding && <NewRequest onCancel={() => setAdding(false)} onDone={(ticket) => { setAdding(false); void qc.invalidateQueries({ queryKey: LIST }); setOpen(ticket.id) }} />}
      {open !== null && <Thread id={open} onBack={() => setOpen(null)} />}
      {!adding && open === null && (
        <>
          {data && data.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
          <ul className="space-y-2">
            {(data ?? []).map((k) => (
              <li key={k.id}>
                <button type="button" onClick={() => setOpen(k.id)} data-testid="sp-row"
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
                  <span className="text-sm font-semibold">{k.number} · {k.subject}</span>
                  <span className="text-xs text-muted-foreground">{t(`status.${k.status}`)} · {new Date(k.updated_at).toLocaleDateString(i18n.language)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
