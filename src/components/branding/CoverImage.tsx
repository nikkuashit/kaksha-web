import { useState } from 'react'

interface CoverImageProps {
  url?: string | null
  /** Extra classes for the image (e.g. opacity). The parent decides the size; the image fills it. */
  className?: string
  /** Descriptive text; omit for a purely decorative cover. */
  alt?: string
  eager?: boolean
}

/** Decorative cover picture that fills its (fixed-size) parent and disappears quietly if it cannot load. */
export function CoverImage({ url, className = '', alt = '', eager = false }: CoverImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (!url || failedUrl === url) {
    return null
  }
  return (
    <img
      src={url}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      data-testid="school-cover"
      className={`absolute inset-0 w-full h-full object-cover ${className}`}
      onError={() => setFailedUrl(url)}
    />
  )
}
