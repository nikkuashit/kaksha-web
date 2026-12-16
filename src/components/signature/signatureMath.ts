/**
 * Pure stroke / bounds maths for the signature pad (no DOM), so it can be unit tested
 * without a canvas. All coordinates are CSS pixels relative to the pad's top-left.
 */

export interface Point {
  x: number
  y: number
}

export interface Stroke {
  points: Point[]
  color: string
  /** Pen thickness in CSS pixels. */
  width: number
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

/** Pen colours offered on the pad (black and blue ink, like a real pen). */
export const PEN_COLORS = { black: '#111111', blue: '#1d3fa8' } as const
export type PenColorName = keyof typeof PEN_COLORS

/** Ink smaller than this (width + height of the raw points, in CSS px) is treated as an accidental tap. */
export const MIN_INK_EXTENT = 6
/** Points closer than this to the previous one are dropped (removes jitter, keeps strokes light). */
export const MIN_POINT_DISTANCE = 0.75
/** Transparent margin around the ink in the exported PNG, in CSS px. */
export const EXPORT_PADDING = 6
/** Longest side of the exported PNG in device pixels. */
export const MAX_EXPORT_SIDE = 1600
/** Export resolution multiplier (independent of the screen's devicePixelRatio). */
export const EXPORT_SCALE = 2

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** Appends a point unless it is (almost) where the pen already is. Returns a new array. */
export function appendPoint(points: Point[], next: Point, minDistance = MIN_POINT_DISTANCE): Point[] {
  const last = points[points.length - 1]
  if (last && distance(last, next) < minDistance) {
    return points
  }
  return [...points, next]
}

export interface QuadSegment {
  /** Quadratic control point. */
  control: Point
  /** Segment end point (the midpoint to the next sample). */
  to: Point
}

/**
 * Smoothing: classic "midpoint" technique. The curve starts at the first sample, every
 * sample becomes the control point of a quadratic curve that ends halfway to the next one,
 * and the curve finishes with a straight line to the last sample. Needs at least 3 points.
 */
export function smoothingSegments(points: Point[]): QuadSegment[] {
  const segments: QuadSegment[] = []
  for (let i = 1; i < points.length - 1; i++) {
    segments.push({ control: points[i]!, to: midpoint(points[i]!, points[i + 1]!) })
  }
  return segments
}

/** Bounds of the raw points of the given strokes, or null when there are none. */
export function pointsBounds(strokes: Stroke[]): Bounds | null {
  let b: Bounds | null = null
  for (const s of strokes) {
    for (const p of s.points) {
      if (!b) {
        b = { minX: p.x, minY: p.y, maxX: p.x, maxY: p.y }
      } else {
        b.minX = Math.min(b.minX, p.x)
        b.minY = Math.min(b.minY, p.y)
        b.maxX = Math.max(b.maxX, p.x)
        b.maxY = Math.max(b.maxY, p.y)
      }
    }
  }
  return b
}

/** Bounds of the visible ink: raw points grown by half of the widest pen. */
export function strokesBounds(strokes: Stroke[]): Bounds | null {
  const b = pointsBounds(strokes)
  if (!b) {
    return null
  }
  const half = Math.max(...strokes.filter((s) => s.points.length > 0).map((s) => s.width)) / 2
  return { minX: b.minX - half, minY: b.minY - half, maxX: b.maxX + half, maxY: b.maxY + half }
}

/** True when nothing worth saving has been drawn (no strokes, or only an accidental tap). */
export function isEmptySignature(strokes: Stroke[]): boolean {
  const b = pointsBounds(strokes)
  if (!b) {
    return true
  }
  return b.maxX - b.minX + (b.maxY - b.minY) < MIN_INK_EXTENT
}

/**
 * Rectangle to export: the ink bounds plus padding, rounded outward to whole pixels.
 * `limit` (the pad's size) optionally clamps it; null when there is no ink.
 */
export function cropRect(strokes: Stroke[], padding = EXPORT_PADDING, limit?: { width: number; height: number }): CropRect | null {
  const b = strokesBounds(strokes)
  if (!b) {
    return null
  }
  let x0 = Math.floor(b.minX - padding)
  let y0 = Math.floor(b.minY - padding)
  let x1 = Math.ceil(b.maxX + padding)
  let y1 = Math.ceil(b.maxY + padding)
  if (limit) {
    x0 = Math.max(0, x0)
    y0 = Math.max(0, y0)
    x1 = Math.min(Math.ceil(limit.width), x1)
    y1 = Math.min(Math.ceil(limit.height), y1)
  }
  return { x: x0, y: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) }
}

/** Output canvas size in device pixels for a crop, never longer than MAX_EXPORT_SIDE. */
export function exportDimensions(crop: CropRect, scale = EXPORT_SCALE): { width: number; height: number; scale: number } {
  const s = Math.min(scale, MAX_EXPORT_SIDE / Math.max(crop.width, crop.height))
  return { width: Math.max(1, Math.round(crop.width * s)), height: Math.max(1, Math.round(crop.height * s)), scale: s }
}

/** Draws one stroke with smoothing. A single point becomes a dot. */
export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  const pts = stroke.points
  if (pts.length === 0) {
    return
  }
  ctx.strokeStyle = stroke.color
  ctx.fillStyle = stroke.color
  ctx.lineWidth = stroke.width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (pts.length === 1) {
    ctx.beginPath()
    ctx.arc(pts[0]!.x, pts[0]!.y, stroke.width / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.beginPath()
  ctx.moveTo(pts[0]!.x, pts[0]!.y)
  if (pts.length === 2) {
    ctx.lineTo(pts[1]!.x, pts[1]!.y)
  } else {
    for (const seg of smoothingSegments(pts)) {
      ctx.quadraticCurveTo(seg.control.x, seg.control.y, seg.to.x, seg.to.y)
    }
    const last = pts[pts.length - 1]!
    ctx.lineTo(last.x, last.y)
  }
  ctx.stroke()
}

export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[]): void {
  for (const s of strokes) {
    drawStroke(ctx, s)
  }
}
