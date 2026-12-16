/** Client-side image checks that mirror the server limits (the server stays the authority). */

export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(',')

export const MB = 1024 * 1024
export const LIMITS = {
  logo: 2 * MB,
  signature: 2 * MB,
  cover: 3 * MB,
} as const
export const MAX_DIMENSION = 4000

export type ImageProblem = 'type' | 'size' | 'empty' | 'dimensions' | 'unreadable'

const EXT_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }

/** The MIME type, falling back to the file extension when the browser gives none. */
function effectiveType(file: File): string {
  if (file.type) {
    return file.type.toLowerCase()
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_TYPES[ext] ?? ''
}

/** Synchronous checks: type, empty file, size. Returns null when the file looks fine. */
export function checkImageFile(file: File, maxBytes: number): ImageProblem | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(effectiveType(file))) {
    return 'type'
  }
  if (file.size === 0) {
    return 'empty'
  }
  if (file.size > maxBytes) {
    return 'size'
  }
  return null
}

/**
 * Decodes the image to check its pixel size. Skipped (returns null) where the browser
 * cannot decode, so the server check still applies. A file that cannot be decoded is "unreadable".
 */
export async function checkImageDimensions(file: File): Promise<ImageProblem | null> {
  if (typeof createImageBitmap !== 'function') {
    return null
  }
  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = bitmap
    bitmap.close?.()
    return width > MAX_DIMENSION || height > MAX_DIMENSION ? 'dimensions' : null
  } catch {
    return 'unreadable'
  }
}

/** All checks, cheapest first. */
export async function validateImage(file: File, maxBytes: number): Promise<ImageProblem | null> {
  return checkImageFile(file, maxBytes) ?? (await checkImageDimensions(file))
}

export function formatMegabytes(bytes: number): string {
  return String(Math.round((bytes / MB) * 10) / 10)
}
