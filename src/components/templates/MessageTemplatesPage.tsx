/**
 * Platform owner: message templates. Every WhatsApp / SMS / voice message Kaksha can send is one row here, shared by
 * all schools. The owner copies the exact text to the provider (Twilio, DLT), pastes back the provider's template id,
 * and marks the row Approved; only approved rows with their id are ever sent. The text itself is read-only.
 */
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  TEMPLATE_CHANNELS, TEMPLATE_STATUSES, templatesApi,
  type MessageTemplate, type TemplateFilters, type TemplateStatus, type TemplateSummary,
} from '../../services/api/templatesApi'
import { serverMessage } from '../identity/serverMessage'

const inputClass =
  'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const buttonClass =
  'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const ghostClass =
  'rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

const STATUS_STYLE: Record<TemplateStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  submitted: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-red-100 text-red-900',
}

function StatusBadge({ status }: { status: TemplateStatus }) {
  const { t } = useTranslation('templates')
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>{t(`status.${status}`)}</span>
}

function SummaryBar({ summary }: { summary: TemplateSummary }) {
  const { t } = useTranslation('templates')
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap items-center gap-2 text-sm" aria-label={t('summary.total', { count: summary.total })}>
        <li className="font-medium text-foreground">{t('summary.total', { count: summary.total })}</li>
        {TEMPLATE_STATUSES.map((s) => (
          <li key={s} className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[s]}`}>
            {t(`summary.${s}`)}: {summary.by_status?.[s] ?? 0}
          </li>
        ))}
      </ul>
      {summary.incomplete_approved > 0 && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t('summary.incomplete', { count: summary.incomplete_approved })}
        </p>
      )}
    </div>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  )
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function TemplatePanel({ row, onSaved }: { row: MessageTemplate; onSaved: () => void }) {
  const { t } = useTranslation('templates')
  const [providerId, setProviderId] = useState(row.provider_template_id)
  const [dltId, setDltId] = useState(row.dlt_template_id)
  const [status, setStatus] = useState<TemplateStatus>(row.approval_status)
  const [notes, setNotes] = useState(row.notes)
  const [problem, setProblem] = useState<string | null>(null)
  const id = (name: string) => `tpl-${row.id}-${name}`

  const save = useMutation({
    mutationFn: () => templatesApi.update(row.id, {
      provider_template_id: providerId, dlt_template_id: dltId, approval_status: status, notes,
    }),
    onSuccess: () => {
      setProblem(null)
      toast.success(t('panel.saved'))
      onSaved()
    },
    onError: (err) => setProblem(serverMessage(err) ?? t('panel.saveFailed')),
  })

  const copy = async () => {
    if (await copyText(row.body)) {
      toast.success(t('panel.copied'))
    } else {
      toast.error(t('panel.copyFailed'))
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} className="space-y-4 border-t border-border bg-muted/30 p-4" aria-label={row.event_label}>
      <p className="text-sm text-muted-foreground">{t(`panel.help.${row.channel}`)}</p>
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">{t('panel.text')}</p>
        <pre data-testid="template-text" className="whitespace-pre-wrap rounded-lg border border-border bg-white p-3 text-sm">{row.body}</pre>
        <button type="button" className={ghostClass} onClick={copy}>{t('panel.copy')}</button>
      </div>
      {row.variables.length > 0 && (
        <div>
          <p className="text-sm font-medium text-foreground">{t('panel.variables')}</p>
          <ul className="text-sm text-muted-foreground">
            {row.variables.map((name, i) => <li key={name}>{t('panel.variableLine', { number: `{{${i + 1}}}`, name })}</li>)}
          </ul>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={id('name')} label={t('panel.name')}>
          <input id={id('name')} className={inputClass} value={row.provider_template_name} readOnly />
        </Field>
        <Field id={id('status')} label={t('panel.status')}>
          <select id={id('status')} className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as TemplateStatus)}>
            {TEMPLATE_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
        </Field>
        {row.channel !== 'voice' && (
          <Field id={id('provider')} label={t('panel.providerId')}>
            <input id={id('provider')} className={inputClass} value={providerId} onChange={(e) => setProviderId(e.target.value)} placeholder={row.channel === 'whatsapp' ? 'HX…' : ''} />
          </Field>
        )}
        {row.channel !== 'whatsapp' && (
          <Field id={id('dlt')} label={t('panel.dltId')}>
            <input id={id('dlt')} className={inputClass} value={dltId} onChange={(e) => setDltId(e.target.value)} />
          </Field>
        )}
        <div className="sm:col-span-2">
          <Field id={id('notes')} label={t('panel.notes')}>
            <textarea id={id('notes')} className={inputClass} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <button type="submit" className={buttonClass} disabled={save.isPending}>
        {save.isPending ? t('panel.saving') : t('panel.save')}
      </button>
    </form>
  )
}

function TemplateRow({ row, open, onToggle, onSaved }: { row: MessageTemplate; open: boolean; onToggle: () => void; onSaved: () => void }) {
  const { t } = useTranslation('templates')
  const name = `${row.event_label} · ${t(`channel.${row.channel}`)} · ${t(`language.${row.language}`, { defaultValue: row.language })}`
  return (
    <li className="overflow-hidden rounded-xl border border-border bg-white">
      <button
        type="button" aria-expanded={open} aria-label={t('row.open', { name })} onClick={onToggle}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <span className="text-sm font-medium text-foreground">{name}</span>
        <span className="flex items-center gap-2">
          <span className={`text-xs ${row.sendable ? 'text-emerald-700' : 'text-muted-foreground'}`}>{row.sendable ? t('sendable.yes') : t('sendable.no')}</span>
          <StatusBadge status={row.approval_status} />
        </span>
      </button>
      {open && <TemplatePanel row={row} onSaved={onSaved} />}
    </li>
  )
}

function Filters({ value, onChange }: { value: TemplateFilters; onChange: (v: TemplateFilters) => void }) {
  const { t } = useTranslation('templates')
  const set = (patch: TemplateFilters) => onChange({ ...value, ...patch })
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      <Field id="tpl-filter-search" label={t('filters.search')}>
        <input id="tpl-filter-search" className={inputClass} value={value.search ?? ''} placeholder={t('filters.searchPlaceholder')} onChange={(e) => set({ search: e.target.value })} />
      </Field>
      <Field id="tpl-filter-status" label={t('filters.status')}>
        <select id="tpl-filter-status" className={inputClass} value={value.status ?? ''} onChange={(e) => set({ status: e.target.value })}>
          <option value="">{t('filters.all')}</option>
          {TEMPLATE_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </select>
      </Field>
      <Field id="tpl-filter-channel" label={t('filters.channel')}>
        <select id="tpl-filter-channel" className={inputClass} value={value.channel ?? ''} onChange={(e) => set({ channel: e.target.value })}>
          <option value="">{t('filters.all')}</option>
          {TEMPLATE_CHANNELS.map((c) => <option key={c} value={c}>{t(`channel.${c}`)}</option>)}
        </select>
      </Field>
      <Field id="tpl-filter-language" label={t('filters.language')}>
        <select id="tpl-filter-language" className={inputClass} value={value.language ?? ''} onChange={(e) => set({ language: e.target.value })}>
          <option value="">{t('filters.all')}</option>
          <option value="en">{t('language.en')}</option>
          <option value="hi">{t('language.hi')}</option>
        </select>
      </Field>
    </div>
  )
}

export function MessageTemplatesPage() {
  const { t } = useTranslation('templates')
  const qc = useQueryClient()
  const [filters, setFilters] = useState<TemplateFilters>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, isError } = useQuery({
    queryKey: ['message-templates', filters],
    queryFn: () => templatesApi.list(filters),
    placeholderData: (previous) => previous,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['message-templates'] })

  const sync = useMutation({
    mutationFn: () => templatesApi.sync(),
    onSuccess: (out) => {
      toast.success(out.created > 0 ? t('sync.done', { created: out.created }) : t('sync.nothing'))
      refresh()
    },
    onError: (err) => toast.error(serverMessage(err) ?? t('loadError')),
  })

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <button type="button" className={ghostClass} onClick={() => sync.mutate()} disabled={sync.isPending}>
          {sync.isPending ? t('sync.working') : t('sync.button')}
        </button>
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('loadError')}</p>}
      {data && <SummaryBar summary={data.summary} />}
      <Filters value={filters} onChange={setFilters} />
      {data && data.rows.length === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      <ul className="space-y-3">
        {(data?.rows ?? []).map((row) => (
          <TemplateRow
            key={row.id} row={row} open={openId === row.id}
            onToggle={() => setOpenId(openId === row.id ? null : row.id)} onSaved={refresh}
          />
        ))}
      </ul>
    </div>
  )
}
