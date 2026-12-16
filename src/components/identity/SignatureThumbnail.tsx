import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Small signature picture on a white box; if the short-lived URL fails it says so instead of showing a broken icon. */
export function SignatureThumbnail({ url, name }: { url: string; name: string }) {
  const { t } = useTranslation('identity')
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (failedUrl === url) {
    return <span className="text-xs text-muted-foreground">{t('authorities.thumbnailFailed')}</span>
  }
  return (
    <div className="h-14 w-40 bg-white border border-border rounded flex items-center justify-center">
      <img
        src={url}
        alt={t('signature.preview.alt', { name })}
        loading="lazy"
        decoding="async"
        className="max-h-12 max-w-full object-contain"
        onError={() => setFailedUrl(url)}
      />
    </div>
  )
}
