import { describe, it, expect, vi, afterEach } from 'vitest'
import { LIMITS, MB, checkImageDimensions, checkImageFile, formatMegabytes, validateImage } from './imageValidation'

const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type })

afterEach(() => vi.unstubAllGlobals())

describe('imageValidation', () => {
  it('accepts PNG, JPEG and WebP within the limit', () => {
    expect(checkImageFile(file('a.png', 'image/png', 10), LIMITS.logo)).toBeNull()
    expect(checkImageFile(file('a.jpg', 'image/jpeg', 10), LIMITS.logo)).toBeNull()
    expect(checkImageFile(file('a.webp', 'image/webp', 10), LIMITS.logo)).toBeNull()
  })

  it('falls back to the extension when the browser reports no type', () => {
    expect(checkImageFile(file('scan.JPEG', '', 10), LIMITS.logo)).toBeNull()
    expect(checkImageFile(file('scan.bmp', '', 10), LIMITS.logo)).toBe('type')
  })

  it('rejects other types, empty files and oversize files', () => {
    expect(checkImageFile(file('a.gif', 'image/gif', 10), LIMITS.logo)).toBe('type')
    expect(checkImageFile(file('a.svg', 'image/svg+xml', 10), LIMITS.logo)).toBe('type')
    expect(checkImageFile(file('a.png', 'image/png', 0), LIMITS.logo)).toBe('empty')
    expect(checkImageFile(file('a.png', 'image/png', 2 * MB), LIMITS.logo)).toBeNull()
    expect(checkImageFile(file('a.png', 'image/png', 2 * MB + 1), LIMITS.logo)).toBe('size')
    expect(checkImageFile(file('a.png', 'image/png', 2 * MB + 1), LIMITS.cover)).toBeNull()
    expect(checkImageFile(file('a.png', 'image/png', 3 * MB + 1), LIMITS.cover)).toBe('size')
  })

  it('checks pixel size when the browser can decode, and skips otherwise', async () => {
    expect(await checkImageDimensions(file('a.png', 'image/png', 10))).toBeNull() // jsdom: no createImageBitmap
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4001, height: 10, close }))
    expect(await checkImageDimensions(file('a.png', 'image/png', 10))).toBe('dimensions')
    expect(close).toHaveBeenCalled()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4000, height: 4000, close }))
    expect(await checkImageDimensions(file('a.png', 'image/png', 10))).toBeNull()
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('bad')))
    expect(await checkImageDimensions(file('a.png', 'image/png', 10))).toBe('unreadable')
  })

  it('validateImage reports the cheap problems first', async () => {
    const decode = vi.fn()
    vi.stubGlobal('createImageBitmap', decode)
    expect(await validateImage(file('a.gif', 'image/gif', 10), LIMITS.logo)).toBe('type')
    expect(decode).not.toHaveBeenCalled()
  })

  it('formats megabytes for messages', () => {
    expect(formatMegabytes(LIMITS.logo)).toBe('2')
    expect(formatMegabytes(LIMITS.cover)).toBe('3')
  })
})
