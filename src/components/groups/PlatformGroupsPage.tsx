/**
 * Platform admin (super_admin): school groups. Create groups, attach/detach
 * schools, manage owner/viewer members.
 */
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Copy, Layers, Loader2, Plus, ShieldAlert, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../contexts/AuthContext'
import { tenantsService } from '../../services/api/tenantsApi'
import {
  useAddGroupMember,
  useAttachSchool,
  useCreatePlatformGroup,
  useDeletePlatformGroup,
  useDetachSchool,
  useGroupMembers,
  usePlatformGroup,
  usePlatformGroups,
  useRemoveGroupMember,
} from '../../hooks/useGroups'
import type { AddMemberResponse, GroupRole, PlatformGroup } from '../../services/api/groupsApi'
import { ErrorState } from '../ui/error-state'
import { Modal } from './Modal'
import { apiErrorText, slugify } from './groupUtils'
import { dynamicKey } from '@/lib/dynamicKey'

const fieldCls = 'w-full px-3 min-h-10 border border-border rounded-lg bg-white'
const btnPrimary =
  'inline-flex items-center gap-2 px-4 min-h-10 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
const btnOutline =
  'inline-flex items-center gap-2 px-3 min-h-9 text-sm font-medium border border-border rounded-lg hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

export function PlatformGroupsPage() {
  const { user } = useAuth()
  const { t } = useTranslation('groups')
  const isSuper = user?.role === 'super_admin'
  const { data: groups = [], isLoading, isError, refetch } = usePlatformGroups(isSuper)
  const [creating, setCreating] = useState(false)
  const [managingId, setManagingId] = useState<PlatformGroup['id'] | null>(null)

  if (user && !isSuper) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <ShieldAlert className="w-12 h-12 text-destructive mb-4" aria-hidden />
        <h1 className="text-lg font-semibold mb-2">{t('platform.denied.title')}</h1>
        <p className="text-muted-foreground">{t('platform.denied.body')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('platform.title')}</h1>
          <p className="text-muted-foreground">{t('platform.subtitle')}</p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className={btnPrimary}>
          <Plus className="w-4 h-4" aria-hidden />
          {t('platform.new')}
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12" role="status" aria-label={t('loading')}>
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden />
        </div>
      ) : isError ? (
        <ErrorState title={t('error.title')} description={t('error.description')} onRetry={() => void refetch()} retryLabel={t('retry')} />
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Layers className="w-12 h-12 text-muted-foreground mb-4" aria-hidden />
          <p className="text-muted-foreground max-w-md">{t('platform.empty')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm min-w-[32rem]">
            <caption className="sr-only">{t('platform.title')}</caption>
            <thead className="bg-muted/30">
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-semibold">{t('platform.col.name')}</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold">{t('platform.col.slug')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('platform.col.schools')}</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">{t('platform.col.members')}</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">{t('platform.col.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {groups.map((g) => (
                <tr key={String(g.id)}>
                  <th scope="row" className="px-4 py-3 text-left font-medium">{g.name}</th>
                  <td className="px-4 py-3 text-muted-foreground">{g.slug}</td>
                  <td className="px-4 py-3 text-right">{g.school_count ?? g.schools?.length ?? 0}</td>
                  <td className="px-4 py-3 text-right">{g.member_count ?? '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setManagingId(g.id)} aria-label={t('platform.manageNamed', { group: g.name })} className={btnOutline}>
                      {t('platform.manage')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && <CreateGroupDialog onClose={() => setCreating(false)} onCreated={(g) => { setCreating(false); setManagingId(g.id) }} />}
      {managingId !== null && <GroupDetailDialog groupId={managingId} onClose={() => setManagingId(null)} />}
    </div>
  )
}

function CreateGroupDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (g: PlatformGroup) => void }) {
  const { t } = useTranslation('groups')
  const create = useCreatePlatformGroup()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const g = await create.mutateAsync({ name: name.trim(), slug: slugify(name) || undefined })
      toast.success(t('platform.created'))
      onCreated(g)
    } catch (err) {
      setError(apiErrorText(err, t('platform.createFailed')))
    }
  }

  return (
    <Modal title={t('platform.newTitle')} description={t('platform.newIntro')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <div>
          <label htmlFor="new-group-name" className="block text-sm font-medium mb-1">{t('platform.groupName')}</label>
          <input id="new-group-name" required value={name} onChange={(e) => setName(e.target.value)} className={fieldCls} autoComplete="off" />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={btnOutline}>{t('cancel')}</button>
          <button type="submit" disabled={!name.trim() || create.isPending} className={btnPrimary}>
            {create.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            {t('platform.createGroup')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function GroupDetailDialog({ groupId, onClose }: { groupId: PlatformGroup['id']; onClose: () => void }) {
  const { t } = useTranslation('groups')
  const detail = usePlatformGroup(groupId)
  const members = useGroupMembers(groupId)
  const orgs = useQuery({ queryKey: ['organizations'], queryFn: () => tenantsService.getOrganizations() })
  const attach = useAttachSchool(groupId)
  const detach = useDetachSchool(groupId)
  const addMember = useAddGroupMember(groupId)
  const removeMember = useRemoveGroupMember(groupId)
  const deleteGroup = useDeletePlatformGroup()

  const [attachSlug, setAttachSlug] = useState('')
  const [confirming, setConfirming] = useState<string | null>(null)
  const [mode, setMode] = useState<'existing' | 'new'>('existing')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [role, setRole] = useState<GroupRole>('owner')
  const [memberError, setMemberError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null)

  const group = detail.data
  const schools = group?.schools ?? []
  const free = (orgs.data ?? []).filter((o) => !o.group)

  const run = async (fn: () => Promise<unknown>, okKey: string, failKey: string) => {
    try {
      await fn()
      toast.success(t(dynamicKey(okKey)))
      return true
    } catch (err) {
      toast.error(apiErrorText(err, t(dynamicKey(failKey))))
      return false
    }
  }

  const onAttach = async () => {
    if (await run(() => attach.mutateAsync(attachSlug), 'platform.attached', 'platform.attachFailed')) {
      setAttachSlug('')
    }
  }

  const onAddMember = async (e: FormEvent) => {
    e.preventDefault()
    setMemberError(null)
    setCreated(null)
    try {
      const res: AddMemberResponse = await addMember.mutateAsync(
        mode === 'existing'
          ? { username: username.trim(), role }
          : { new_user: { username: username.trim() || undefined, email: email.trim(), first_name: firstName.trim(), last_name: lastName.trim() }, role },
      )
      const password = res.credentials?.password ?? res.password ?? res.generated_password
      if (password) {
        setCreated({ username: res.credentials?.username ?? res.username ?? username.trim(), password })
      }
      setUsername('')
      setEmail('')
      setFirstName('')
      setLastName('')
    } catch (err) {
      setMemberError(apiErrorText(err, t('platform.members.addFailed')))
    }
  }

  const canAdd =
    // An existing account is looked up by username; a new one may leave it blank (the API generates it).
    (mode === 'existing' ? username.trim() !== '' : email.trim() !== '' && firstName.trim() !== '') && !addMember.isPending

  return (
    <Modal title={group?.name ?? t('platform.manage')} description={t('platform.detailIntro')} onClose={onClose} wide>
      {detail.isLoading ? (
        <div className="flex justify-center py-8" role="status" aria-label={t('loading')}>
          <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden />
        </div>
      ) : detail.isError || !group ? (
        <ErrorState title={t('error.title')} description={t('error.description')} onRetry={() => void detail.refetch()} retryLabel={t('retry')} />
      ) : (
        <div className="space-y-8">
          {/* Schools */}
          <section aria-labelledby="pg-schools">
            <h3 id="pg-schools" className="text-sm font-semibold text-muted-foreground uppercase mb-2">{t('platform.schools.title')}</h3>
            {schools.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('platform.schools.empty')}</p>
            ) : (
              <ul className="divide-y divide-border border border-border rounded-lg">
                {schools.map((s) => (
                  <li key={s.slug} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">{s.name} <span className="text-muted-foreground">({s.slug})</span></span>
                    {confirming === `school:${s.slug}` ? (
                      <span className="flex items-center gap-2 flex-shrink-0">
                        <button type="button" className={btnOutline} onClick={() => setConfirming(null)}>{t('cancel')}</button>
                        <button
                          type="button"
                          className="px-3 min-h-9 text-sm font-medium bg-destructive text-white rounded-lg"
                          onClick={() => void run(() => detach.mutateAsync(s.slug), 'platform.detached', 'platform.detachFailed').then(() => setConfirming(null))}
                        >
                          {t('platform.schools.confirmDetach')}
                        </button>
                      </span>
                    ) : (
                      <button type="button" className={btnOutline} onClick={() => setConfirming(`school:${s.slug}`)} aria-label={t('platform.schools.detachNamed', { school: s.name })}>
                        {t('platform.schools.detach')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-end gap-2 mt-3">
              <div className="flex-1 min-w-[12rem]">
                <label htmlFor="attach-school" className="block text-sm font-medium mb-1">{t('platform.schools.attachLabel')}</label>
                <select id="attach-school" value={attachSlug} onChange={(e) => setAttachSlug(e.target.value)} className={fieldCls}>
                  <option value="">{free.length === 0 ? t('platform.schools.noneFree') : t('platform.schools.choose')}</option>
                  {free.map((o) => (
                    <option key={o.slug} value={o.slug}>{o.name} ({o.slug})</option>
                  ))}
                </select>
              </div>
              <button type="button" disabled={!attachSlug || attach.isPending} onClick={() => void onAttach()} className={btnPrimary}>
                {t('platform.schools.attach')}
              </button>
            </div>
          </section>

          {/* Members */}
          <section aria-labelledby="pg-members">
            <h3 id="pg-members" className="text-sm font-semibold text-muted-foreground uppercase mb-2">{t('platform.members.title')}</h3>
            {members.isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" aria-label={t('loading')} />
            ) : members.isError ? (
              <p role="alert" className="text-sm text-destructive">{t('error.description')}</p>
            ) : (members.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('platform.members.empty')}</p>
            ) : (
              <ul className="divide-y divide-border border border-border rounded-lg">
                {(members.data ?? []).map((m) => (
                  <li key={m.username} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">
                      {m.name || `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username}{' '}
                      <span className="text-muted-foreground">({m.username})</span>
                      <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-muted">{t(`role.${m.role}`)}</span>
                    </span>
                    {confirming === `member:${m.username}` ? (
                      <span className="flex items-center gap-2 flex-shrink-0">
                        <button type="button" className={btnOutline} onClick={() => setConfirming(null)}>{t('cancel')}</button>
                        <button
                          type="button"
                          className="px-3 min-h-9 text-sm font-medium bg-destructive text-white rounded-lg"
                          onClick={() => void run(() => removeMember.mutateAsync(m.username), 'platform.members.removed', 'platform.members.removeFailed').then(() => setConfirming(null))}
                        >
                          {t('platform.members.confirmRemove')}
                        </button>
                      </span>
                    ) : (
                      <button type="button" className={btnOutline} onClick={() => setConfirming(`member:${m.username}`)} aria-label={t('platform.members.removeNamed', { user: m.username })}>
                        <Trash2 className="w-4 h-4" aria-hidden />
                        {t('platform.members.remove')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {created && (
              <div role="alert" className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-2">
                <p className="flex gap-2"><AlertTriangle className="w-5 h-5 flex-shrink-0" aria-hidden />{t('platform.members.oneTime')}</p>
                <p>
                  {t('platform.members.usernameIs')} <span className="font-mono" data-testid="member-username">{created.username}</span>
                </p>
                <p className="flex items-center gap-2">
                  <span>{t('platform.members.passwordIs')} <span className="font-mono break-all" data-testid="member-password">{created.password}</span></span>
                  <button
                    type="button"
                    className={btnOutline}
                    onClick={() => void navigator.clipboard.writeText(created.password).then(() => toast.success(t('result.copied')), () => toast.error(t('add.copyFailed')))}
                    aria-label={t('result.copyNamed', { what: t('result.password') })}
                  >
                    <Copy className="w-4 h-4" aria-hidden />
                    {t('result.copy')}
                  </button>
                </p>
                <button type="button" className={btnOutline} onClick={() => setCreated(null)}>{t('platform.members.savedIt')}</button>
              </div>
            )}

            <form onSubmit={(e) => void onAddMember(e)} className="mt-4 space-y-3 p-3 border border-border rounded-lg bg-card">
              <fieldset className="flex flex-wrap gap-4 text-sm">
                <legend className="font-medium mb-1">{t('platform.members.addTitle')}</legend>
                <label className="flex items-center gap-2 min-h-9 cursor-pointer">
                  <input type="radio" name="member-mode" checked={mode === 'existing'} onChange={() => setMode('existing')} />
                  {t('platform.members.modeExisting')}
                </label>
                <label className="flex items-center gap-2 min-h-9 cursor-pointer">
                  <input type="radio" name="member-mode" checked={mode === 'new'} onChange={() => setMode('new')} />
                  {t('platform.members.modeNew')}
                </label>
              </fieldset>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="member-username" className="block text-sm font-medium mb-1">{t('platform.members.username')}</label>
                  <input id="member-username" value={username} onChange={(e) => setUsername(e.target.value)} className={fieldCls} autoComplete="off" />
                </div>
                <div>
                  <label htmlFor="member-role" className="block text-sm font-medium mb-1">{t('platform.members.role')}</label>
                  <select id="member-role" value={role} onChange={(e) => setRole(e.target.value as GroupRole)} className={fieldCls}>
                    <option value="owner">{t('platform.members.roleOwner')}</option>
                    <option value="viewer">{t('platform.members.roleViewer')}</option>
                  </select>
                </div>
                {mode === 'new' && (
                  <>
                    <div>
                      <label htmlFor="member-first" className="block text-sm font-medium mb-1">{t('platform.members.firstName')}</label>
                      <input id="member-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={fieldCls} autoComplete="off" />
                    </div>
                    <div>
                      <label htmlFor="member-last" className="block text-sm font-medium mb-1">{t('platform.members.lastName')}</label>
                      <input id="member-last" value={lastName} onChange={(e) => setLastName(e.target.value)} className={fieldCls} autoComplete="off" />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="member-email" className="block text-sm font-medium mb-1">{t('platform.members.email')}</label>
                      <input id="member-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldCls} autoComplete="off" />
                    </div>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{mode === 'new' ? t('platform.members.newHint') : t('platform.members.existingHint')}</p>
              {memberError && <p role="alert" className="text-sm text-destructive">{memberError}</p>}
              <button type="submit" disabled={!canAdd} className={btnPrimary}>
                {addMember.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                {t('platform.members.add')}
              </button>
            </form>
          </section>

          {/* Danger zone */}
          <section aria-labelledby="pg-danger" className="border-t border-border pt-4">
            <h3 id="pg-danger" className="text-sm font-semibold text-muted-foreground uppercase mb-2">{t('platform.delete.title')}</h3>
            <p className="text-sm text-muted-foreground mb-2">{t('platform.delete.body')}</p>
            {confirming === 'group' ? (
              <div className="flex items-center gap-2">
                <button type="button" className={btnOutline} onClick={() => setConfirming(null)}>{t('cancel')}</button>
                <button
                  type="button"
                  className="px-3 min-h-9 text-sm font-medium bg-destructive text-white rounded-lg"
                  onClick={() => void run(() => deleteGroup.mutateAsync(groupId), 'platform.delete.done', 'platform.delete.failed').then((ok) => ok && onClose())}
                >
                  {t('platform.delete.confirm')}
                </button>
              </div>
            ) : (
              <button type="button" className={`${btnOutline} text-destructive`} onClick={() => setConfirming('group')}>
                <Trash2 className="w-4 h-4" aria-hidden />
                {t('platform.delete.button')}
              </button>
            )}
          </section>
        </div>
      )}
    </Modal>
  )
}
