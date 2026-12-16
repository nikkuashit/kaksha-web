import { cropRect, drawStrokes, exportDimensions, isEmptySignature, type Stroke } from './signatureMath'

/**
 * Renders the strokes (and nothing else: no baseline guide, no background) into a fresh
 * canvas cropped to the ink bounds and returns a transparent PNG data URL.
 * Returns null when the signature is empty or canvas is unavailable.
 */
export function exportStrokesToDataUrl(strokes: Stroke[], limit?: { width: number; height: number }): string | null {
  if (isEmptySignature(strokes)) {
    return null
  }
  const crop = cropRect(strokes, undefined, limit)
  if (!crop) {
    return null
  }
  const { width, height, scale } = exportDimensions(crop)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return null
  }
  // Fresh canvas pixels are fully transparent; never fill a background.
  ctx.setTransform(scale, 0, 0, scale, -crop.x * scale, -crop.y * scale)
  drawStrokes(ctx, strokes)
  return canvas.toDataURL('image/png')
}
