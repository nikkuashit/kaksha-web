import { useState } from 'react'

interface SchoolLogoProps {
  url?: string | null
  /** School name: used for the alt text and the fallback letter. */
  name: string
  /** Box size in px. The box is fixed so a late or broken image never shifts the layout. */
  size?: number
  /** Classes for the letter fallback (background, colour, radius). */
  fallbackClassName?: string
  /** True when the school name is printed next to the logo (empty alt, avoids double reading). */
  decorative?: boolean
  eager?: boolean
}

/** The school logo in a fixed square, or the school's initial letter when there is none or it fails to load. */
export function SchoolLogo({
  url,
  name,
  size = 36,
  fallbackClassName = 'bg-primary text-primary-foreground rounded-lg',
  decorative = false,
  eager = false,
}: SchoolLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = !!url && failedUrl !== url
  return showImage ? (
    <div className="flex-shrink-0 bg-white rounded-lg overflow-hidden" style={{ width: size, height: size }}>
      <img
        src={url}
        alt={decorative ? '' : `${name} logo`}
        width={size}
        height={size}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        data-testid="school-logo"
        className="w-full h-full object-contain"
        onError={() => setFailedUrl(url)}
      />
    </div>
  ) : (
    <div
      className={`flex-shrink-0 flex items-center justify-center font-bold ${fallbackClassName}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      aria-hidden
      data-testid="school-logo-fallback"
    >
      {name.trim().charAt(0).toUpperCase()}
    </div>
  )
}
