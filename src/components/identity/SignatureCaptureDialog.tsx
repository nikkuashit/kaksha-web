import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Modal } from '../groups/Modal'
import { SignaturePad } from '../signature/SignaturePad'
import { SignaturePreview } from '../signature/SignaturePreview'
import { ImageDropZone } from './ImageDropZone'
import { serverMessage } from './serverMessage'
import { useConfirm } from '../ui/confirm-dialog'
import { useSetSignature, type SignaturePayload } from '../../hooks/useIdentity'
import { LIMITS, formatMegabytes, validateImage } from '../../lib/imageValidation'
import type { Authority } from '../../services/api/identityApi'

type Tab = 'draw' | 'upload'
const TABS: Tab[] = ['draw', 'upload']

interface SignatureCaptureDialogProps {
  authority: Authority
  onClose: () => void
}

/** Capture a signature (draw or upload), preview it as it prints, require consent, save. */
export function SignatureCaptureDialog({ authority, onClose }: SignatureCaptureDialogProps) {
  const { t } = useTranslation('identity')
  const setSignature = useSetSignature()
  const { confirm, dialog } = useConfirm()
  const uid = useId()
  const [tab, setTab] = useState<Tab>('draw')
  const [drawn, setDrawn] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [consent, setConsent] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  // Object URL for the uploaded file's preview; revoked when replaced or on close.
  useEffect(() => {
    if (!file) {
      setFileUrl(null)
      return undefined
    }
    const url = URL.createObjectURL(file)
    setFileUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const hasSignature = tab === 'draw' ? !!drawn : !!file
  const previewSrc = tab === 'draw' ? drawn : fileUrl
  const canSave = hasSignature && consent && !setSignature.isPending

  const onPickFile = async (picked: File) => {
    setProblem(null)
    const code = await validateImage(picked, LIMITS.signature)
    if (code) {
      setFile(null)
      setProblem(t(`errors.${code}`, { max: formatMegabytes(LIMITS.signature) }))
      return
    }
    setFile(picked)
  }

  const save = async () => {
    if (!canSave) {
      return
    }
    setProblem(null)
    let payload: SignaturePayload
    if (tab === 'draw' && drawn) {
      payload = { kind: 'data_url', dataUrl: drawn }
    } else if (tab === 'upload' && file) {
      payload = { kind: 'file', file }
    } else {
      return
    }
    if (authority.has_signature) {
      setConfirming(true)
      const ok = await confirm({
        title: t('signature.replaceConfirm.title'),
        description: t('signature.replaceConfirm.description', { name: authority.name }),
        confirmLabel: t('signature.replaceConfirm.confirm'),
        cancelLabel: t('actions.cancel'),
        destructive: true,
      })
      setConfirming(false)
      if (!ok) {
        return
      }
    }
    try {
      await setSignature.mutateAsync({ id: authority.id, payload, consent })
      toast.success(t('signature.saved', { name: authority.name }))
      onClose()
    } catch (err) {
      setProblem(serverMessage(err) ?? t('signature.saveFailed'))
    }
  }

  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
      return
    }
    e.preventDefault()
    setTab((cur) => (cur === 'draw' ? 'upload' : 'draw'))
  }

  const tabBtn = (id: Tab) => (
    <button
      key={id}
      type="button"
      role="tab"
      id={`${uid}-tab-${id}`}
      aria-selected={tab === id}
      aria-controls={`${uid}-panel-${id}`}
      tabIndex={tab === id ? 0 : -1}
      onClick={() => setTab(id)}
      className={`px-4 min-h-[44px] sm:min-h-[36px] text-sm font-medium border-b-2 -mb-px ${
        tab === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
      }`}
    >
      {t(`signature.tabs.${id}`)}
    </button>
  )

  const consentId = `${uid}-consent`
  return (
    <>
      <Modal
        title={t('signature.title', { name: authority.name })}
        description={t('signature.description')}
        onClose={onClose}
        dismissible={!setSignature.isPending && !confirming}
        wide
      >
        <div className="space-y-4">
          <div role="tablist" aria-label={t('signature.tabsLabel')} className="flex border-b border-border" onKeyDown={onTabKey}>
            {TABS.map(tabBtn)}
          </div>

          <div role="tabpanel" id={`${uid}-panel-draw`} aria-labelledby={`${uid}-tab-draw`} hidden={tab !== 'draw'}>
            {/* Always mounted (just hidden) so strokes survive a trip to the Upload tab. */}
            <SignaturePad onChange={setDrawn} onRequestUpload={() => setTab('upload')} disabled={setSignature.isPending} />
          </div>

          <div role="tabpanel" id={`${uid}-panel-upload`} aria-labelledby={`${uid}-tab-upload`} hidden={tab !== 'upload'}>
            {tab === 'upload' && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{t('signature.upload.help', { max: formatMegabytes(LIMITS.signature) })}</p>
                <ImageDropZone
                  testId="signature-upload-zone"
                  onFile={(f) => void onPickFile(f)}
                  disabled={setSignature.isPending}
                  buttonLabel={file ? t('actions.replace') : t('signature.upload.choose')}
                  inputLabel={t('signature.upload.inputLabel')}
                  dropHint={t('signature.upload.dropHint')}
                >
                  {fileUrl ? (
                    <div className="h-24 bg-white border border-border rounded flex items-center justify-center">
                      <img src={fileUrl} alt={t('signature.upload.previewAlt')} className="max-h-24 max-w-full object-contain" />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t('signature.upload.none')}</p>
                  )}
                </ImageDropZone>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">{t('signature.preview.title')}</h3>
            <SignaturePreview src={previewSrc} name={authority.name} designation={authority.designation} />
          </div>

          <label htmlFor={consentId} className="flex items-start gap-3 min-h-[44px] sm:min-h-0 text-sm">
            <input
              id={consentId}
              type="checkbox"
              className="w-4 h-4 mt-0.5"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              aria-required="true"
            />
            <span>{t('signature.consent', { name: authority.name })}</span>
          </label>

          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={setSignature.isPending} className="px-4 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm disabled:opacity-50">
              {t('actions.cancel')}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!canSave}
              className="px-4 min-h-[44px] sm:min-h-[36px] bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {setSignature.isPending ? t('actions.saving') : t('signature.save')}
            </button>
          </div>
        </div>
      </Modal>
      {dialog}
    </>
  )
}
