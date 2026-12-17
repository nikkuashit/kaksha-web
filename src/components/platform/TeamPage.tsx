/** Company console > Team: the owner adds people, changes their role, deactivates them and resets passwords. */
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { platformApi, type NewMember, type PlatformRole, type TeamList, type TeamMember } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'

const TEAM_KEY = ['platform', 'team'] as const
const inputClass = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const ghost = 'rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const EMPTY: NewMember = { username: '', email: '', first_name: '', last_name: '', role: '' }

const fullName = (m: Pick<TeamMember, 'first_name' | 'last_name' | 'username'>) =>
  `${m.first_name} ${m.last_name}`.trim() || m.username

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  )
}

function Secret({ title, username, password, onDone }: { title: string; username: string; password: string; onDone: () => void }) {
  const { t } = useTranslation('platform')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      toast.success(t('team.created.copied'))
    } catch {
      toast.error(t('team.created.copyFailed'))
    }
  }
  return (
    <section role="alertdialog" aria-labelledby="team-secret-title" className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h2 id="team-secret-title" className="text-base font-semibold text-foreground">{title}</h2>
      <p className="text-sm text-foreground">{t('team.created.body')}</p>
      <p className="text-sm text-foreground">{t('team.created.username', { username })}</p>
      <div>
        <p className="text-sm font-medium text-foreground">{t('team.created.password')}</p>
        <code data-testid="temporary-password" className="mt-1 inline-block rounded bg-white px-3 py-2 font-mono text-base select-all">{password}</code>
      </div>
      <div className="flex gap-2">
        <button type="button" className={ghost} onClick={() => void copy()}>{t('team.created.copy')}</button>
        <button type="button" className={primary} onClick={onDone}>{t('team.created.done')}</button>
      </div>
    </section>
  )
}

function AddForm({ roles, onCreated, onCancel }: { roles: TeamList['assignable_roles']; onCreated: (m: TeamMember & { temporary_password: string }) => void; onCancel: () => void }) {
  const { t } = useTranslation('platform')
  const [form, setForm] = useState<NewMember>(EMPTY)
  const [problem, setProblem] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: () => platformApi.addMember({ ...form, username: form.username.trim(), email: form.email.trim() }),
    onSuccess: onCreated,
    onError: (err) => setProblem(serverMessage(err) ?? t('team.actions.failed')),
  })
  const set = (patch: Partial<NewMember>) => setForm((f) => ({ ...f, ...patch }))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setProblem(null)
    create.mutate()
  }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="team-add-title">
      <h2 id="team-add-title" className="text-base font-semibold text-foreground">{t('team.form.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('team.form.help')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="tm-first" label={t('team.form.firstName')}><input id="tm-first" className={inputClass} value={form.first_name} onChange={(e) => set({ first_name: e.target.value })} /></Field>
        <Field id="tm-last" label={t('team.form.lastName')}><input id="tm-last" className={inputClass} value={form.last_name} onChange={(e) => set({ last_name: e.target.value })} /></Field>
        <Field id="tm-username" label={t('team.form.username')}><input id="tm-username" className={inputClass} autoComplete="off" value={form.username} onChange={(e) => set({ username: e.target.value })} /></Field>
        <Field id="tm-email" label={t('team.form.email')}><input id="tm-email" type="email" className={inputClass} value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
        <Field id="tm-role" label={t('team.form.role')}>
          <select id="tm-role" className={inputClass} value={form.role} onChange={(e) => set({ role: e.target.value })}>
            <option value="">{t('team.form.choose')}</option>
            {roles.map((r) => <option key={r.key} value={r.key}>{t(`role.${r.key}`)}</option>)}
          </select>
        </Field>
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={create.isPending}>{create.isPending ? t('team.form.creating') : t('team.form.create')}</button>
        <button type="button" className={ghost} onClick={onCancel}>{t('team.form.cancel')}</button>
      </div>
    </form>
  )
}

function MemberRow({ m, roles, onSecret }: { m: TeamMember; roles: TeamList['assignable_roles']; onSecret: (title: string, username: string, password: string) => void }) {
  const { t, i18n } = useTranslation('platform')
  const qc = useQueryClient()
  const { confirm, dialog } = useConfirm()
  const refresh = () => qc.invalidateQueries({ queryKey: TEAM_KEY })
  const name = fullName(m)
  const update = useMutation({
    mutationFn: (body: Parameters<typeof platformApi.updateMember>[1]) => platformApi.updateMember(m.id, body),
    onSuccess: () => { toast.success(t('team.actions.saved')); void refresh() },
    onError: (err) => toast.error(serverMessage(err) ?? t('team.actions.failed')),
  })
  const reset = useMutation({
    mutationFn: () => platformApi.resetPassword(m.id),
    onSuccess: (out) => { onSecret(t('team.created.title', { name }), out.username, out.temporary_password); void refresh() },
    onError: (err) => toast.error(serverMessage(err) ?? t('team.actions.failed')),
  })
  const deactivate = async () => {
    const ok = await confirm({
      title: t('team.confirm.deactivateTitle', { name }), description: t('team.confirm.deactivateBody'),
      confirmLabel: t('team.confirm.confirmDeactivate'), cancelLabel: t('team.confirm.cancel'), destructive: true,
    })
    if (ok) { update.mutate({ is_active: false }) }
  }
  const resetPassword = async () => {
    const ok = await confirm({
      title: t('team.confirm.resetTitle', { name }), description: t('team.confirm.resetBody'),
      confirmLabel: t('team.confirm.confirmReset'), cancelLabel: t('team.confirm.cancel'), destructive: true,
    })
    if (ok) { reset.mutate() }
  }
  const last = m.last_login ? new Date(m.last_login).toLocaleString(i18n.language) : t('team.never')

  return (
    <li className="rounded-xl border border-border bg-white p-4" data-testid="team-member">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{name} <span className="font-normal text-muted-foreground">({m.username})</span></p>
          <p className="text-xs text-muted-foreground">{m.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('team.columns.lastSignIn')}: {last}</p>
          <p className="mt-1 flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full px-2 py-0.5 font-medium ${m.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}>
              {m.is_active ? t('team.status.active') : t('team.status.inactive')}
            </span>
            {m.is_active && m.must_change_password && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">{t('team.status.mustChange')}</span>}
          </p>
        </div>
        {m.is_owner ? (
          <div className="text-sm">
            <span className="rounded bg-primary/10 px-2 py-1 font-medium text-primary">{t('team.owner')}</span>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">{t('team.ownerNote')}</p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`role-${m.id}`}>{t('team.actions.role', { name })}</label>
            <select id={`role-${m.id}`} className={`${inputClass} w-auto`} value={m.role} disabled={update.isPending}
              onChange={(e) => update.mutate({ role: e.target.value as PlatformRole })}>
              {roles.map((r) => <option key={r.key} value={r.key}>{t(`role.${r.key}`)}</option>)}
            </select>
            <button type="button" className={ghost} onClick={() => void resetPassword()} disabled={reset.isPending}>{t('team.actions.reset')}</button>
            {m.is_active
              ? <button type="button" className={ghost} onClick={() => void deactivate()} disabled={update.isPending}>{t('team.actions.deactivate')}</button>
              : <button type="button" className={ghost} onClick={() => update.mutate({ is_active: true })} disabled={update.isPending}>{t('team.actions.activate')}</button>}
          </div>
        )}
      </div>
      {dialog}
    </li>
  )
}

export function TeamPage() {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data, isError } = useQuery({ queryKey: TEAM_KEY, queryFn: () => platformApi.team(), retry: false })
  const [adding, setAdding] = useState(false)
  const [secret, setSecret] = useState<{ title: string; username: string; password: string } | null>(null)

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('team.title')}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t('team.subtitle')}</p>
        </div>
        {!adding && !secret && <button type="button" className={primary} onClick={() => setAdding(true)}>{t('team.add')}</button>}
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('team.loadError')}</p>}
      {secret && <Secret title={secret.title} username={secret.username} password={secret.password} onDone={() => setSecret(null)} />}
      {adding && data && (
        <AddForm roles={data.assignable_roles} onCancel={() => setAdding(false)}
          onCreated={(m) => {
            setAdding(false)
            setSecret({ title: t('team.created.title', { name: fullName(m) }), username: m.username, password: m.temporary_password })
            void qc.invalidateQueries({ queryKey: TEAM_KEY })
          }} />
      )}
      <ul className="space-y-3">
        {(data?.results ?? []).map((m) => (
          <MemberRow key={m.id} m={m} roles={data?.assignable_roles ?? []} onSecret={(title, username, password) => setSecret({ title, username, password })} />
        ))}
      </ul>
    </div>
  )
}
