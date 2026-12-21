/**
 * "Add school" wizard for group owners: details -> create -> one-time admin
 * credentials. People, students and fees owed are never copied from a sibling.
 */
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Check, Copy, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateGroupSchool } from '../../hooks/useGroups'
import {
  COPYABLE_ITEMS,
  type CopyableItem,
  type CreateGroupSchoolResponse,
  type GroupId,
  type GroupSchool,
} from '../../services/api/groupsApi'
import { Modal } from './Modal'
import { SLUG_MAX, SLUG_MIN, TENANT_BASE_DOMAIN, apiErrorText, slugProblem, slugify } from './groupUtils'

interface AddSchoolDialogProps {
  groupId: GroupId
  /** The group's existing schools: "copy setup from" choices and slugs already taken. */
  schools: Pick<GroupSchool, 'slug' | 'name'>[]
  onClose: () => void
}

export function AddSchoolDialog({ groupId, schools, onClose }: AddSchoolDialogProps) {
  const { t } = useTranslation('groups')
  const create = useCreateGroupSchool(groupId)

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [adminEmail, setAdminEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [cloneFrom, setCloneFrom] = useState('')
  const [items, setItems] = useState<Set<CopyableItem>>(new Set(COPYABLE_ITEMS))
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CreateGroupSchoolResponse | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const takenSlugs = schools.map((s) => s.slug)
  const problem = slug ? slugProblem(slug, takenSlugs) : null
  const slugOk = slug !== '' && problem === null

  const onNameChange = (value: string) => {
    setName(value)
    if (!slugEdited) {setSlug(slugify(value))}
  }

  const toggleItem = (item: CopyableItem) =>
    setItems((prev) => {
      const next = new Set(prev)
      if (next.has(item)) {next.delete(item)} else {next.add(item)}
      return next
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const copy = COPYABLE_ITEMS.filter((i) => items.has(i))
    try {
      const res = await create.mutateAsync({
        name: name.trim(),
        slug,
        email: adminEmail.trim(),
        admin_email: adminEmail.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(cloneFrom && copy.length > 0 ? { clone_from: cloneFrom, clone: copy } : {}),
      })
      setResult(res)
    } catch (err) {
      setError(apiErrorText(err, t('add.error')))
    }
  }

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000)
    } catch {
      toast.error(t('add.copyFailed'))
    }
  }

  // ---- Result screen --------------------------------------------------------
  if (result) {
    const creds = result.admin ?? result.admin_credentials ?? result.credentials
    const school = result.school ?? result.organization
    const url = `https://${school?.slug ?? slug}.${TENANT_BASE_DOMAIN}`
    return (
      <Modal title={t('result.title', { school: school?.name ?? name })} onClose={onClose} dismissible={false}>
        <div className="space-y-4">
          <div role="alert" className="flex gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" aria-hidden />
            <p>{t('result.warning')}</p>
          </div>
          {creds ? (
            <dl className="space-y-3 text-sm">
              {([
                ['url', t('result.url'), url],
                ['username', t('result.username'), creds.username],
                ['password', t('result.password'), creds.password],
              ] as const).map(([key, label, value]) => (
                <div key={key} className="flex items-center justify-between gap-3 p-3 bg-muted/30 rounded-lg">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-mono break-all" data-testid={`credential-${key}`}>{value}</dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(key, value)}
                    aria-label={t('result.copyNamed', { what: label })}
                    className="inline-flex items-center gap-1.5 px-3 min-h-9 text-sm border border-border rounded-lg hover:bg-muted flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  >
                    {copied === key ? <Check className="w-4 h-4 text-green-600" aria-hidden /> : <Copy className="w-4 h-4" aria-hidden />}
                    {copied === key ? t('result.copied') : t('result.copy')}
                  </button>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">{t('result.noCredentials')}</p>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 min-h-10 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              {t('result.done')}
            </button>
          </div>
        </div>
      </Modal>
    )
  }

  // ---- Form -----------------------------------------------------------------
  const hintId = 'add-school-slug-hint'
  const fieldCls = 'w-full px-3 min-h-10 border border-border rounded-lg bg-white'
  const canSubmit = name.trim() !== '' && slugOk && adminEmail.trim() !== '' && !create.isPending

  return (
    <Modal title={t('add.title')} description={t('add.intro')} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="add-school-name" className="block text-sm font-medium mb-1">{t('add.name')}</label>
          <input id="add-school-name" required value={name} onChange={(e) => onNameChange(e.target.value)} className={fieldCls} autoComplete="off" />
        </div>

        <div>
          <label htmlFor="add-school-slug" className="block text-sm font-medium mb-1">{t('add.slug')}</label>
          <input
            id="add-school-slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugEdited(true)
              setSlug(e.target.value.toLowerCase().trim())
            }}
            aria-invalid={problem !== null}
            aria-describedby={hintId}
            className={`${fieldCls} font-mono`}
            autoComplete="off"
            spellCheck={false}
          />
          <p id={hintId} aria-live="polite" className={`text-xs mt-1 ${problem ? 'text-destructive' : 'text-muted-foreground'}`}>
            {problem
              ? t(`add.slugProblem.${problem}`, { min: SLUG_MIN, max: SLUG_MAX })
              : t('add.slugHint', { address: `${slug || t('add.slugPlaceholder')}.${TENANT_BASE_DOMAIN}` })}
          </p>
        </div>

        <div>
          <label htmlFor="add-school-email" className="block text-sm font-medium mb-1">{t('add.adminEmail')}</label>
          <input id="add-school-email" required type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className={fieldCls} autoComplete="off" />
          <p className="text-xs text-muted-foreground mt-1">{t('add.adminEmailHint')}</p>
        </div>

        <div>
          <label htmlFor="add-school-phone" className="block text-sm font-medium mb-1">{t('add.phone')}</label>
          <input id="add-school-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldCls} autoComplete="off" />
        </div>

        {schools.length > 0 && (
          <div>
            <label htmlFor="add-school-clone" className="block text-sm font-medium mb-1">{t('add.cloneFrom')}</label>
            <select id="add-school-clone" value={cloneFrom} onChange={(e) => setCloneFrom(e.target.value)} className={fieldCls}>
              <option value="">{t('add.cloneNone')}</option>
              {schools.map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
            </select>

            {cloneFrom && (
              <fieldset className="mt-3 p-3 border border-border rounded-lg bg-card">
                <legend className="px-1 text-sm font-medium">{t('add.copyLegend')}</legend>
                <div className="grid sm:grid-cols-2 gap-1">
                  {COPYABLE_ITEMS.map((item) => (
                    <label key={item} className="flex items-center gap-2 min-h-9 text-sm cursor-pointer">
                      <input type="checkbox" checked={items.has(item)} onChange={() => toggleItem(item)} className="w-4 h-4" />
                      {t(`add.items.${item}`)}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">{t('add.neverCopied')}</p>
              </fieldset>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">{error}</p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 min-h-10 text-sm font-medium border border-border rounded-lg hover:bg-muted">
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 px-4 min-h-10 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {create.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            {create.isPending ? t('add.creating') : t('add.submit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
