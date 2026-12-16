import { describe, it, expect, vi } from 'vitest'
import {
  EXPORT_PADDING,
  MAX_EXPORT_SIDE,
  appendPoint,
  cropRect,
  distance,
  drawStroke,
  exportDimensions,
  isEmptySignature,
  midpoint,
  pointsBounds,
  smoothingSegments,
  strokesBounds,
  type Stroke,
} from './signatureMath'

const stroke = (pts: [number, number][], width = 2, color = '#111111'): Stroke => ({
  points: pts.map(([x, y]) => ({ x, y })),
  color,
  width,
})

/** A recording 2d context: `fns` are the spies, `ctx` is the same object typed for drawStroke. */
function fakeCtx() {
  const fns = {
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  }
  return { fns, ctx: fns as unknown as CanvasRenderingContext2D & { strokeStyle: string; lineWidth: number; lineCap: string } }
}

describe('signature maths', () => {
  it('computes distance and midpoint', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
    expect(midpoint({ x: 0, y: 0 }, { x: 4, y: 10 })).toEqual({ x: 2, y: 5 })
  })

  it('drops points that are too close to the previous one', () => {
    const a = [{ x: 0, y: 0 }]
    expect(appendPoint(a, { x: 0.2, y: 0.2 })).toBe(a)
    expect(appendPoint(a, { x: 5, y: 0 })).toEqual([{ x: 0, y: 0 }, { x: 5, y: 0 }])
  })

  it('builds one quadratic segment per interior point, ending at the midpoint to the next', () => {
    const segs = smoothingSegments(stroke([[0, 0], [10, 0], [20, 10], [30, 10]]).points)
    expect(segs).toHaveLength(2)
    expect(segs[0]).toEqual({ control: { x: 10, y: 0 }, to: { x: 15, y: 5 } })
    expect(segs[1]).toEqual({ control: { x: 20, y: 10 }, to: { x: 25, y: 10 } })
    expect(smoothingSegments(stroke([[0, 0], [1, 1]]).points)).toEqual([])
  })

  it('bounds: none without points, raw bounds, and ink bounds grown by half the widest pen', () => {
    expect(pointsBounds([])).toBeNull()
    expect(strokesBounds([stroke([])])).toBeNull()
    const s = [stroke([[10, 20], [50, 40]], 4), stroke([[5, 60]], 6)]
    expect(pointsBounds(s)).toEqual({ minX: 5, minY: 20, maxX: 50, maxY: 60 })
    expect(strokesBounds(s)).toEqual({ minX: 2, minY: 17, maxX: 53, maxY: 63 })
  })

  it('treats no strokes and a mere tap as empty, a real line as signed', () => {
    expect(isEmptySignature([])).toBe(true)
    expect(isEmptySignature([stroke([[10, 10]])])).toBe(true)
    expect(isEmptySignature([stroke([[10, 10], [11, 11]])])).toBe(true)
    expect(isEmptySignature([stroke([[10, 10], [40, 10]])])).toBe(false)
  })

  it('crops to the ink bounds plus padding, rounded outward', () => {
    const rect = cropRect([stroke([[20, 30], [120, 80]], 2.5)])
    // ink: 18.75..121.25 x 28.75..81.25 ; padding 6 -> floor/ceil
    expect(rect).toEqual({ x: 12, y: 22, width: 116, height: 66 })
    expect(cropRect([])).toBeNull()
  })

  it('clamps the crop to the pad when a limit is given', () => {
    const rect = cropRect([stroke([[1, 1], [95, 45]], 2)], EXPORT_PADDING, { width: 100, height: 50 })
    expect(rect).toEqual({ x: 0, y: 0, width: 100, height: 50 })
  })

  it('exports at 2x and never longer than the max side', () => {
    expect(exportDimensions({ x: 0, y: 0, width: 100, height: 50 })).toEqual({ width: 200, height: 100, scale: 2 })
    const big = exportDimensions({ x: 0, y: 0, width: 4000, height: 1000 })
    expect(big.width).toBe(MAX_EXPORT_SIDE)
    expect(big.height).toBe(400)
    expect(big.scale).toBeCloseTo(0.4)
  })

  it('draws a single point as a dot, two points as a line, more as smoothed curves', () => {
    const dot = fakeCtx()
    drawStroke(dot.ctx, stroke([[5, 5]], 4))
    expect(dot.fns.arc).toHaveBeenCalledWith(5, 5, 2, 0, Math.PI * 2)
    expect(dot.fns.fill).toHaveBeenCalled()

    const line = fakeCtx()
    drawStroke(line.ctx, stroke([[0, 0], [10, 10]]))
    expect(line.fns.moveTo).toHaveBeenCalledWith(0, 0)
    expect(line.fns.lineTo).toHaveBeenCalledWith(10, 10)
    expect(line.fns.quadraticCurveTo).not.toHaveBeenCalled()

    const curve = fakeCtx()
    drawStroke(curve.ctx, stroke([[0, 0], [10, 0], [20, 10], [30, 10]], 3, '#1d3fa8'))
    expect(curve.fns.quadraticCurveTo).toHaveBeenCalledTimes(2)
    expect(curve.fns.lineTo).toHaveBeenLastCalledWith(30, 10)
    expect(curve.ctx.strokeStyle).toBe('#1d3fa8')
    expect(curve.ctx.lineWidth).toBe(3)
    expect(curve.ctx.lineCap).toBe('round')
  })
})
