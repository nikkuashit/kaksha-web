import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Loader2, Pencil, PenLine, Plus, Power, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../contexts/AuthContext'
import {
  useAuthorities,
  useCreateAuthority,
  useDeactivateAuthority,
  useUpdateAuthority,
} from '../../hooks/useIdentity'
import type { Authority, AuthorityInput } from '../../services/api/identityApi'
import { useConfirm } from '../ui/confirm-dialog'
import { AuthorityFormDialog } from './AuthorityFormDialog'
import { SignatureCaptureDialog } from './SignatureCaptureDialog'
import { serverMessage } from './serverMessage'
import { SignatureThumbnail } from './SignatureThumbnail'

type Editing = { kind: 'form'; authority?: Authority } | { kind: 'signature'; authority: Authority } | null

const smallBtn =
  'inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

/** Settings section: the people whose name and signature appear on school documents. */
export function AuthoritiesSection() {
  const { t } = useTranslation('identity')
  const { readOnly } = useAuth()
  const canEdit = !readOnly
  const { data, isLoading, isError, refetch } = useAuthorities()
  const create = useCreateAuthority()
  const update = useUpdateAuthority()
  const deactivate = useDeactivateAuthority()
  const { confirm, dialog } = useConfirm()
  const [editing, setEditing] = useState<Editing>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const close = () => {
    setEditing(null)
    setFormError(null)
  }

  const onSaveForm = async (input: AuthorityInput) => {
    setFormError(null)
    const existing = editing?.kind === 'form' ? editing.authority : undefined
    try {
      if (existing) {
        await update.mutateAsync({ id: existing.id, input })
        toast.success(t('authorities.updated', { name: input.name }))
      } else {
        await create.mutateAsync(input)
        toast.success(t('authorities.created', { name: input.name }))
      }
      close()
    } catch (err) {
      setFormError(serverMessage(err) ?? t('authorities.saveFailed'))
    }
  }

  const onDeactivate = async (a: Authority) => {
    const ok = await confirm({
      title: t('authorities.deactivateConfirm.title', { name: a.name }),
      description: t('authorities.deactivateConfirm.description'),
      confirmLabel: t('authorities.deactivate'),
      cancelLabel: t('actions.cancel'),
      destructive: true,
    })
    if (!ok) {
      return
    }
    try {
      await deactivate.mutateAsync(a.id)
      toast.success(t('authorities.deactivated', { name: a.name }))
    } catch {
      toast.error(t('authorities.deactivateFailed'))
    }
  }

  const onReactivate = async (a: Authority) => {
    try {
      await update.mutateAsync({ id: a.id, input: { is_active: true } })
      toast.success(t('authorities.reactivated', { name: a.name }))
    } catch {
      toast.error(t('authorities.saveFailed'))
    }
  }

  return (
    <section className="bg-white rounded-lg border border-border p-6 space-y-4" aria-label={t('authorities.title')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('authorities.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('authorities.description')}</p>
          {!canEdit && <p className="text-sm text-muted-foreground mt-1">{t('readOnlyNote')}</p>}
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setEditing({ kind: 'form' })}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[36px] bg-primary text-primary-foreground rounded-lg text-sm font-medium"
          >
            <Plus className="w-4 h-4" aria-hidden /> {t('authorities.add')}
          </button>
        )}
      </div>

      {isLoading && (
        <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> {t('loading')}
        </div>
      )}
      {isError && (
        <div role="alert" className="text-sm text-destructive flex items-center gap-3">
          {t('authorities.loadFailed')}
          <button type="button" className={smallBtn} onClick={() => void refetch()}>
            {t('actions.retry')}
          </button>
        </div>
      )}
      {data && data.length === 0 && <p className="text-sm text-muted-foreground">{t('authorities.empty')}</p>}

      {data && data.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2" aria-label={t('authorities.listLabel')}>
          {data.map((a) => (
            <li
              key={a.id}
              data-testid={`authority-${a.id}`}
              className={`rounded-lg border border-border p-4 space-y-3 ${a.is_active ? '' : 'bg-muted/40'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground truncate">{a.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">{a.designation}</p>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  {a.is_default && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{t('authorities.default')}</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${a.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'}`}>
                    {a.is_active ? t('authorities.active') : t('authorities.inactive')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">{t('authorities.usedFor')}</span>
                {a.uses.length === 0 && <span className="text-xs text-muted-foreground">{t('authorities.noUses')}</span>}
                {a.uses.map((u) => (
                  <span key={u} className="text-xs px-2 py-0.5 rounded-full bg-muted text-foreground">
                    {t(`uses.${u}`)}
                  </span>
                ))}
              </div>

              <div>
                {a.has_signature && a.signature_url ? (
                  <SignatureThumbnail url={a.signature_url} name={a.name} />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden /> {t('authorities.noSignature')}
                  </span>
                )}
              </div>

              {canEdit && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={smallBtn} onClick={() => setEditing({ kind: 'form', authority: a })} aria-label={t('authorities.editAria', { name: a.name })}>
                    <Pencil className="w-4 h-4" aria-hidden /> {t('actions.edit')}
                  </button>
                  <button type="button" className={smallBtn} onClick={() => setEditing({ kind: 'signature', authority: a })} aria-label={t(a.has_signature ? 'authorities.replaceSignatureAria' : 'authorities.addSignatureAria', { name: a.name })}>
                    <PenLine className="w-4 h-4" aria-hidden /> {a.has_signature ? t('authorities.replaceSignature') : t('authorities.addSignature')}
                  </button>
                  {a.is_active ? (
                    <button type="button" className={`${smallBtn} text-destructive`} onClick={() => void onDeactivate(a)} aria-label={t('authorities.deactivateAria', { name: a.name })}>
                      <Power className="w-4 h-4" aria-hidden /> {t('authorities.deactivate')}
                    </button>
                  ) : (
                    <button type="button" className={smallBtn} onClick={() => void onReactivate(a)} aria-label={t('authorities.reactivateAria', { name: a.name })}>
                      <RotateCcw className="w-4 h-4" aria-hidden /> {t('authorities.reactivate')}
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing?.kind === 'form' && (
        <AuthorityFormDialog
          authority={editing.authority}
          saving={create.isPending || update.isPending}
          error={formError}
          onSave={(input) => void onSaveForm(input)}
          onClose={close}
        />
      )}
      {editing?.kind === 'signature' && <SignatureCaptureDialog authority={editing.authority} onClose={close} />}
      {dialog}
    </section>
  )
}
