import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../ui/confirm-dialog'
import { useRemoveIdentityImage, useSaveIdentity, useSchoolIdentity } from '../../hooks/useIdentity'
import { LIMITS, formatMegabytes, validateImage, type ImageProblem } from '../../lib/imageValidation'
import type { IdentityField } from '../../services/api/identityApi'
import { ImageDropZone } from './ImageDropZone'
import { serverMessage } from './serverMessage'
import { PreviewImage } from './PreviewImage'
import { ThemeColorSection } from './ThemeColorSection'

interface SlotProps {
  field: IdentityField
  url: string | null
  canEdit: boolean
  optional?: boolean
}

/** One picture (logo or cover): preview, upload / replace / remove, validation and messages. */
function IdentityImageSlot({ field, url, canEdit, optional = false }: SlotProps) {
  const { t } = useTranslation('identity')
  const save = useSaveIdentity()
  const remove = useRemoveIdentityImage()
  const { confirm, dialog } = useConfirm()
  const [problem, setProblem] = useState<string | null>(null)
  const maxBytes = LIMITS[field]
  const busy = save.isPending || remove.isPending

  const problemText = (code: ImageProblem) => t(`errors.${code}`, { max: formatMegabytes(maxBytes) })

  const onFile = async (file: File) => {
    setProblem(null)
    const code = await validateImage(file, maxBytes)
    if (code) {
      setProblem(problemText(code))
      return
    }
    try {
      await save.mutateAsync({ [field]: file })
      toast.success(t(`${field}.saved`))
    } catch (err) {
      setProblem(serverMessage(err) ?? t('errors.uploadFailed'))
    }
  }

  const onRemove = async () => {
    setProblem(null)
    const ok = await confirm({
      title: t(`${field}.removeConfirm.title`),
      description: t(`${field}.removeConfirm.description`),
      confirmLabel: t('actions.remove'),
      cancelLabel: t('actions.cancel'),
      destructive: true,
    })
    if (!ok) {
      return
    }
    try {
      await remove.mutateAsync(field)
      toast.success(t(`${field}.removed`))
    } catch {
      setProblem(t('errors.removeFailed'))
    }
  }

  const titleId = `identity-${field}-title`
  return (
    <div className="space-y-2" role="group" aria-labelledby={titleId}>
      <div className="flex items-center gap-2">
        <h3 id={titleId} className="text-sm font-semibold text-foreground">
          {t(`${field}.title`)}
        </h3>
        {optional && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{t('optional')}</span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{t(`${field}.helper`)}</p>

      {canEdit ? (
        <ImageDropZone
          testId={`identity-${field}-zone`}
          onFile={(f) => void onFile(f)}
          disabled={busy}
          buttonLabel={url ? t('actions.replace') : t('actions.upload')}
          inputLabel={t(`${field}.inputLabel`)}
          dropHint={t('dropHint', { max: formatMegabytes(maxBytes) })}
        >
          <PreviewImage field={field} url={url} alt={t(`${field}.previewAlt`)} emptyText={t(`${field}.none`)} />
        </ImageDropZone>
      ) : (
        <div className="rounded-lg border border-border p-3 bg-card">
          <PreviewImage field={field} url={url} alt={t(`${field}.previewAlt`)} emptyText={t(`${field}.none`)} />
        </div>
      )}

      {canEdit && url && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void onRemove()}
          className="inline-flex items-center gap-2 px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm text-destructive hover:bg-destructive/10 disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" aria-hidden /> {t('actions.remove')}
        </button>
      )}
      {busy && (
        <p role="status" className="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> {remove.isPending ? t('removing') : t('uploading')}
        </p>
      )}
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      {dialog}
    </div>
  )
}

/** Settings card: school logo and optional cover picture. */
export function SchoolIdentityCard() {
  const { t } = useTranslation('identity')
  const { readOnly } = useAuth()
  const { data, isLoading, isError } = useSchoolIdentity()
  const canEdit = !readOnly

  if (isLoading) {
    return (
      <div role="status" className="bg-white rounded-lg border border-border p-6 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> {t('loading')}
      </div>
    )
  }
  if (isError || !data) {
    return (
      <div role="alert" className="bg-white rounded-lg border border-border p-6">
        {t('loadFailed')}
      </div>
    )
  }

  return (
    <section className="bg-white rounded-lg border border-border p-6 space-y-6" aria-label={t('card.title')}>
      <div>
        <h2 className="text-lg font-semibold">{t('card.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('card.description')}</p>
        {!canEdit && <p className="text-sm text-muted-foreground mt-1">{t('readOnlyNote')}</p>}
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <IdentityImageSlot field="logo" url={data.logo_url} canEdit={canEdit} />
        <IdentityImageSlot field="cover" url={data.cover_url} canEdit={canEdit} optional />
      </div>
      <div className="border-t border-border pt-6">
        <ThemeColorSection savedColor={data.theme_color ?? null} canEdit={canEdit} logoUrl={data.logo_url} />
      </div>
    </section>
  )
}
