/** Create, edit and remove system banners. School admins: their school. Super admins: platform-wide too. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { useAuth } from '@/contexts/AuthContext'
import { useDeleteBanner, useManagedBanners, useSaveBanner } from '@/hooks/useReportTools'
import { fromLocalInput, toLocalInput } from './bannerState'
import { reportToolsError, type BannerLevel, type ManagedBanner } from '@/services/api/reportToolsApi'

const field = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'
const ROLES = ['school_admin', 'school_staff', 'parent', 'student'] as const
const LEVELS: BannerLevel[] = ['info', 'warning', 'critical']

interface Form {
  message: string
  level: BannerLevel
  starts_at: string
  ends_at: string
  audience_roles: string[]
  is_active: boolean
  platform: boolean
}
const empty: Form = { message: '', level: 'info', starts_at: '', ends_at: '', audience_roles: [], is_active: true, platform: false }

export function BannerManager() {
  const { t } = useTranslation(['reportTools', 'common'])
  const { user } = useAuth()
  const isSuper = user?.role === 'super_admin'
  const list = useManagedBanners()
  const save = useSaveBanner()
  const del = useDeleteBanner()
  const [form, setForm] = useState<Form>(empty)
  const [editing, setEditing] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await save.mutateAsync({
        id: editing ?? undefined,
        body: {
          message: form.message.trim(), level: form.level, is_active: form.is_active,
          starts_at: fromLocalInput(form.starts_at), ends_at: fromLocalInput(form.ends_at),
          audience_roles: form.audience_roles, ...(editing ? {} : { scope: form.platform ? 'platform' : 'school' }),
        },
      })
      toast.success(t('banner.saved'))
      setForm(empty); setEditing(null)
    } catch (err) {
      toast.error(reportToolsError(err))
    }
  }

  const edit = (b: ManagedBanner) => {
    setEditing(b.id)
    setForm({
      message: b.message, level: b.level, starts_at: toLocalInput(b.starts_at), ends_at: toLocalInput(b.ends_at),
      audience_roles: b.audience_roles, is_active: b.is_active, platform: b.scope === 'platform',
    })
  }
  const remove = async (id: string) => {
    try { await del.mutateAsync(id) } catch (err) { toast.error(reportToolsError(err)) }
  }
  const toggleRole = (r: string) =>
    setForm({ ...form, audience_roles: form.audience_roles.includes(r) ? form.audience_roles.filter((x) => x !== r) : [...form.audience_roles, r] })

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => void submit(e)} className="bg-white rounded-lg border border-border p-4 space-y-4">
        <div>
          <label htmlFor="bn-msg" className="block text-sm font-medium mb-1.5">{t('banner.message')}</label>
          <textarea id="bn-msg" required maxLength={500} rows={2} className={`${field} w-full`} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="bn-level" className="block text-sm mb-1.5">{t('banner.level')}</label>
            <select id="bn-level" className={field} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as BannerLevel })}>
              {LEVELS.map((l) => <option key={l} value={l}>{t(`banner.levels.${l}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bn-start" className="block text-sm mb-1.5">{t('banner.starts')}</label>
            <input id="bn-start" type="datetime-local" className={field} value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
          </div>
          <div>
            <label htmlFor="bn-end" className="block text-sm mb-1.5">{t('banner.ends')}</label>
            <input id="bn-end" type="datetime-local" className={field} value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm pb-2">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            {t('banner.active')}
          </label>
          {isSuper && !editing && (
            <label className="flex items-center gap-2 text-sm pb-2">
              <input type="checkbox" checked={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.checked })} />
              {t('banner.platform')}
            </label>
          )}
        </div>
        <fieldset>
          <legend className="text-sm mb-1.5">{t('banner.audience')}</legend>
          <div className="flex flex-wrap gap-4">
            {ROLES.map((r) => (
              <label key={r} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.audience_roles.includes(r)} onChange={() => toggleRole(r)} />
                {t(`banner.roles.${r}`)}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-1">{t('banner.audienceHelp')}</p>
        </fieldset>
        {form.level === 'critical' && <p className="text-xs text-red-700">{t('banner.criticalHelp')}</p>}
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={save.isPending || !form.message.trim()}>{editing ? t('banner.update') : t('banner.create')}</Button>
          {editing && <Button type="button" size="sm" variant="outline" onClick={() => { setEditing(null); setForm(empty) }}>{t('common:cancel')}</Button>}
        </div>
      </form>

      {list.isError ? (
        <ErrorState description={reportToolsError(list.error)} onRetry={() => void list.refetch()} retryLabel={t('common:retry')} />
      ) : (
        <ul className="space-y-2">
          {(list.data ?? []).length === 0 && <li className="text-sm text-muted-foreground">{t('banner.none')}</li>}
          {(list.data ?? []).map((b) => (
            <li key={b.id} className="bg-white rounded-lg border border-border p-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm">{b.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t(`banner.levels.${b.level}`)} - {b.scope === 'platform' ? t('banner.scopePlatform') : t('banner.scopeSchool')}
                  {!b.is_active ? ` - ${t('banner.off')}` : ''}
                  {b.audience_roles.length ? ` - ${b.audience_roles.map((r) => t(`banner.roles.${r}`, { defaultValue: r })).join(', ')}` : ` - ${t('banner.everyone')}`}
                </p>
              </div>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`${t('banner.edit')} ${b.message}`} onClick={() => edit(b)}><Pencil aria-hidden="true" /></Button>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`${t('banner.delete')} ${b.message}`} onClick={() => void remove(b.id)}><Trash2 aria-hidden="true" /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
