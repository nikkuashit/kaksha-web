/** Company console > Campaigns: email announcements to school administrators. Draft, preview exactly who and what, send once. */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { platformApi, type Campaign, type CampaignAudience } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const AUDIENCES: CampaignAudience[] = ['all', 'trial', 'active', 'ended']
const KEY = ['platform', 'campaigns']

function Preview({ campaign, canSend }: { campaign: Campaign; canSend: boolean }) {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { confirm, dialog } = useConfirm()
  const { data, isError } = useQuery({ queryKey: [...KEY, campaign.id, 'preview'], queryFn: () => platformApi.previewCampaign(campaign.id), retry: false })
  const send = useMutation({
    mutationFn: () => platformApi.sendCampaign(campaign.id),
    onSuccess: (c) => { toast.success(t('campaigns.sentDone', { count: c.sent_count })); void qc.invalidateQueries({ queryKey: KEY }) },
    onError: (err) => toast.error(serverMessage(err) ?? t('campaigns.failed')),
  })
  const ask = async () => {
    if (!data) {return}
    const ok = await confirm({ title: t('campaigns.sendTitle'), description: t('campaigns.sendBody', { count: data.count }), confirmLabel: t('campaigns.send') })
    if (ok) {send.mutate()}
  }
  return (
    <div className="space-y-3 border-t border-border pt-3" data-testid="campaign-preview">
      <ErrorLine message={isError ? t('campaigns.previewError') : null} />
      {data && (
        <>
          <p className="text-sm" data-testid="preview-count">{t('campaigns.willGo', { count: data.count })}{data.skipped_opted_out > 0 ? ` ${t('campaigns.optedOut', { count: data.skipped_opted_out })}` : ''}</p>
          {data.sample.length > 0 && <p className="text-xs text-muted-foreground">{t('campaigns.sample')}: {data.sample.join(', ')}</p>}
          {data.too_many && <p role="alert" className="text-sm text-destructive">{t('campaigns.tooMany', { limit: data.limit })}</p>}
          <pre className="whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm" data-testid="preview-text">{data.text}</pre>
          {canSend && <button type="button" className={primary} disabled={send.isPending || data.count === 0 || data.too_many} onClick={() => void ask()}>{t('campaigns.send')}</button>}
        </>
      )}
      {dialog}
    </div>
  )
}

function NewCampaign({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', subject: '', body: '', audience: 'all' as CampaignAudience })
  const [problem, setProblem] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: () => platformApi.createCampaign(form),
    onSuccess: () => { toast.success(t('campaigns.created')); void qc.invalidateQueries({ queryKey: KEY }); onDone() },
    onError: (err) => setProblem(serverMessage(err) ?? t('campaigns.failed')),
  })
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  return (
    <form className={`${card} space-y-3`} aria-labelledby="camp-new-title" onSubmit={(e) => { e.preventDefault(); setProblem(null); create.mutate() }}>
      <h2 id="camp-new-title" className="text-base font-semibold">{t('campaigns.new')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="cp-name" label={t('campaigns.name')}><input id="cp-name" className={inputClass} value={form.name} onChange={set('name')} required /></Field>
        <Field id="cp-audience" label={t('campaigns.audience')}>
          <select id="cp-audience" className={inputClass} value={form.audience} onChange={set('audience')}>{AUDIENCES.map((a) => <option key={a} value={a}>{t(`campaigns.audiences.${a}`)}</option>)}</select>
        </Field>
      </div>
      <Field id="cp-subject" label={t('campaigns.subject')}><input id="cp-subject" className={inputClass} value={form.subject} onChange={set('subject')} required /></Field>
      <Field id="cp-body" label={t('campaigns.body')} help={t('campaigns.bodyHelp')}><textarea id="cp-body" rows={8} className={inputClass} value={form.body} onChange={set('body')} required /></Field>
      <ErrorLine message={problem} />
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending}>{t('campaigns.saveDraft')}</button>
        <button type="button" className={ghost} onClick={onDone}>{t('leads.add.cancel')}</button>
      </div>
    </form>
  )
}

export function CampaignsPage() {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const writable = !!me && (me.everything || me.capabilities.includes('campaigns.write'))
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: () => platformApi.campaigns(), retry: false })
  const remove = useMutation({
    mutationFn: (id: number) => platformApi.deleteCampaign(id),
    onSuccess: () => { toast.success(t('campaigns.removed')); void qc.invalidateQueries({ queryKey: KEY }) },
    onError: (err) => toast.error(serverMessage(err) ?? t('campaigns.failed')),
  })
  return (
    <div className="space-y-5">
      <PageHeader title={t('campaigns.title')} subtitle={t('campaigns.subtitle')}
        actions={writable && !adding ? <button type="button" className={primary} onClick={() => setAdding(true)}>{t('campaigns.new')}</button> : undefined} />
      {adding && <NewCampaign onDone={() => setAdding(false)} />}
      <ErrorLine message={isError ? t('campaigns.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('campaigns.empty')}</p>}
      <ul className="space-y-2">
        {data?.results.map((c) => (
          <li key={c.id} data-testid="campaign-row" className={`${card} space-y-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-muted-foreground">{t(`campaigns.audiences.${c.audience}`)} · {c.status === 'sent' ? t('campaigns.sentSummary', { sent: c.sent_count, failed: c.failed_count, skipped: c.skipped_count }) : t('campaigns.draft')}</span>
              </span>
              {c.status === 'draft' && (
                <span className="flex gap-2">
                  <button type="button" className={ghost} onClick={() => setOpen(open === c.id ? null : c.id)}>{t('campaigns.preview')}</button>
                  {writable && <button type="button" className={ghost} disabled={remove.isPending} onClick={() => remove.mutate(c.id)}>{t('campaigns.remove')}</button>}
                </span>
              )}
            </div>
            {open === c.id && c.status === 'draft' && <Preview campaign={c} canSend={writable} />}
          </li>
        ))}
      </ul>
    </div>
  )
}
