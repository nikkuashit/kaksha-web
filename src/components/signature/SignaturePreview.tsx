import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface SignaturePreviewProps {
  /** Signature image URL or data URL; null shows an empty slot. */
  src: string | null
  name: string
  designation: string
}

/** How the signature will look on a document: image above a line, name and designation below. */
export function SignaturePreview({ src, name, designation }: SignaturePreviewProps) {
  const { t } = useTranslation('identity')
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = !!src && failedSrc !== src
  return (
    <figure
      className="inline-block min-w-[220px] max-w-full bg-white border border-border rounded-md px-6 pt-4 pb-3 text-center"
      aria-label={t('signature.preview.label')}
      data-testid="signature-preview"
    >
      <div className="h-20 flex items-end justify-center">
        {showImage ? (
          <img
            src={src}
            alt={t('signature.preview.alt', { name: name || '' })}
            className="max-h-20 max-w-full object-contain"
            onError={() => setFailedSrc(src)}
          />
        ) : (
          <span className="text-xs text-muted-foreground pb-2">{t('signature.preview.empty')}</span>
        )}
      </div>
      <div className="border-t border-gray-700 mt-1" />
      <figcaption className="mt-1">
        <div className="text-sm font-semibold text-gray-900">{name || t('signature.preview.namePlaceholder')}</div>
        <div className="text-xs text-gray-600">{designation || t('signature.preview.designationPlaceholder')}</div>
      </figcaption>
    </figure>
  )
}
