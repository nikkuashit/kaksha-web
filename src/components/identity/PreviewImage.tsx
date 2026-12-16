import { useState } from 'react'
import type { IdentityField } from '../../services/api/identityApi'

interface PreviewImageProps {
  field: IdentityField
  url: string | null
  alt: string
  emptyText: string
}

/** Fixed-size preview: logo on a checkerboard (shows transparency), cover as a wide banner. */
export function PreviewImage({ field, url, alt, emptyText }: PreviewImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const ok = !!url && failedUrl !== url
  const box =
    field === 'logo'
      ? 'w-40 h-40'
      : 'w-full h-32 sm:h-40'
  const checker =
    field === 'logo'
      ? {
          backgroundColor: '#fff',
          backgroundImage:
            'linear-gradient(45deg,#e5e7eb 25%,transparent 25%,transparent 75%,#e5e7eb 75%),linear-gradient(45deg,#e5e7eb 25%,transparent 25%,transparent 75%,#e5e7eb 75%)',
          backgroundSize: '16px 16px',
          backgroundPosition: '0 0,8px 8px',
        }
      : { backgroundColor: '#f3f4f6' }
  return (
    <div
      className={`${box} rounded-md border border-border overflow-hidden flex items-center justify-center`}
      style={checker}
      data-testid={`identity-${field}-preview`}
    >
      {ok ? (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`w-full h-full ${field === 'logo' ? 'object-contain' : 'object-cover'}`}
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span className="text-sm text-muted-foreground px-2 text-center bg-white/80 rounded">{emptyText}</span>
      )}
    </div>
  )
}
