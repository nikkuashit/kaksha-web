/** Company console > one lead: details, stage, owner, next follow-up, and the history of what was said. */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, LEAD_STATUSES, platformApi, type LeadDetail } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const KEY = (id: string) => ['platform', 'lead', id] as const

export function LeadPage({ id }: { id: string }) {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const writable = can(me, 'leads.write')
  const { data: lead, isError } = useQuery({ queryKey: KEY(id), queryFn: () => platformApi.lead(id), retry: false })
  const { data: people } = useQuery({ queryKey: ['platform', 'assignees'], queryFn: () => platformApi.assignees(), retry: false })
  const [text, setText] = useState('')
  const [kind, setKind] = useState<'note' | 'call' | 'email'>('call')
  const [lostOpen, setLostOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const refresh = (next: LeadDetail) => { qc.setQueryData(KEY(id), next); void qc.invalidateQueries({ queryKey: ['platform', 'leads'] }) }
  const update = useMutation({
    mutationFn: (body: Record<string, unknown>) => platformApi.updateLead(Number(id), body),
    onSuccess: (next) => { setProblem(null); toast.success(t('leads.saved')); refresh(next) },
    onError: (err) => setProblem(serverMessage(err) ?? t('leads.failed')),
  })
  const log = useMutation({
    mutationFn: () => platformApi.addLeadActivity(Number(id), kind, text.trim()),
    onSuccess: (next) => { setText(''); setProblem(null); refresh(next) },
    onError: (err) => setProblem(serverMessage(err) ?? t('leads.failed')),
  })

  if (isError) {return <ErrorLine message={t('leads.loadError')} />}
  if (!lead) {return <p className="text-sm text-muted-foreground">{t('school.loading')}</p>}
  return (
    <div className="space-y-5">
      <PageHeader title={lead.school_name} subtitle={[lead.contact_name, lead.phone, lead.email, lead.city].filter(Boolean).join(' · ')}
        actions={<Link to="/platform/leads" className={ghost}>{t('leads.back')}</Link>} />
      <div className={`${card} grid gap-3 sm:grid-cols-3`}>
        <Field id="lp-status" label={t('leads.filters.status')}>
          <select id="lp-status" className={inputClass} value={lead.status} disabled={!writable || update.isPending}
            onChange={(e) => { if (e.target.value === 'lost' && lead.status !== 'lost') { setLostOpen(true) } else { update.mutate({ status: e.target.value }) } }}>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{t(`leads.status.${s}`)}</option>)}
          </select>
        </Field>
        <Field id="lp-owner" label={t('leads.filters.owner')}>
          <select id="lp-owner" className={inputClass} value={lead.owner ?? ''} disabled={!writable || update.isPending} onChange={(e) => update.mutate({ owner: e.target.value || null })}>
            <option value="">{t('leads.unowned')}</option>
            {(people?.results ?? []).map((p) => <option key={p.username} value={p.username}>{p.name}</option>)}
          </select>
        </Field>
        <Field id="lp-follow" label={t('leads.fields.followUp')}>
          <input id="lp-follow" type="date" className={inputClass} value={lead.follow_up_on ?? ''} disabled={!writable || update.isPending} onChange={(e) => update.mutate({ follow_up_on: e.target.value || null })} />
        </Field>
      </div>
      {lostOpen && writable && (
        <form className={`${card} space-y-2`} onSubmit={(e) => { e.preventDefault(); update.mutate({ status: 'lost', lost_reason: reason.trim() }); setLostOpen(false); setReason('') }}>
          <Field id="lp-lost" label={t('leads.lostReason')}><input id="lp-lost" className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex gap-2">
            <button type="submit" className={primary} disabled={!reason.trim()}>{t('leads.markLost')}</button>
            <button type="button" className={ghost} onClick={() => { setLostOpen(false); setReason('') }}>{t('leads.add.cancel')}</button>
          </div>
        </form>
      )}
      {lead.status === 'lost' && lead.lost_reason && <p className="text-sm text-muted-foreground">{t('leads.lostBecause', { reason: lead.lost_reason })}</p>}
      <ErrorLine message={problem} />
      <ul className="space-y-3" aria-label={t('leads.history')}>
        {lead.activities.map((a) => (
          <li key={a.id} data-testid={`act-${a.kind}`} className="rounded-xl border border-border bg-white p-4">
            <p className="text-xs text-muted-foreground">{t(`leads.kind.${a.kind}`)} · {a.author} · {new Date(a.created_at).toLocaleString(i18n.language)}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{a.body}</p>
          </li>
        ))}
      </ul>
      {writable && (
        <form className={`${card} space-y-3`} onSubmit={(e) => { e.preventDefault(); log.mutate() }}>
          <div className="flex gap-4 text-sm">
            {(['call', 'email', 'note'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{t(`leads.kind.${k}`)}</label>
            ))}
          </div>
          <label htmlFor="lp-body" className="sr-only">{t('leads.whatHappened')}</label>
          <textarea id="lp-body" rows={3} className={inputClass} placeholder={t('leads.whatHappened')} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className={primary} disabled={log.isPending || !text.trim()}>{t('leads.record')}</button>
        </form>
      )}
    </div>
  )
}
