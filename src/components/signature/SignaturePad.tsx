/**
 * SignaturePad: draw a signature with a mouse, finger or stylus.
 *
 *  - Pointer Events (one code path for mouse, touch and pen), touch-action:none so the
 *    page does not scroll while signing; pressure is ignored on purpose.
 *  - Strokes are smoothed with quadratic curves and stored as vectors, so resizing the
 *    window or changing devicePixelRatio just redraws them crisply.
 *  - Clear, stroke-based Undo, black/blue pen, thickness slider.
 *  - The "Sign here" baseline is a DOM overlay: it can never end up in the export.
 *  - The export is rendered from the vectors into a fresh canvas, cropped to the ink,
 *    with a transparent background.
 *  - A canvas cannot be drawn on with a keyboard: the hint points to the Upload tab.
 */
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type PointerEvent as ReactPointerEvent, type Ref } from 'react'
import { Eraser, Undo2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { exportStrokesToDataUrl } from './signatureExport'
import {
  PEN_COLORS,
  appendPoint,
  drawStrokes,
  isEmptySignature,
  type PenColorName,
  type Point,
  type Stroke,
} from './signatureMath'

export interface SignaturePadHandle {
  clear: () => void
  undo: () => void
  isEmpty: () => boolean
  /** Transparent PNG cropped to the ink, or null when the pad is empty. */
  toDataUrl: () => string | null
}

interface SignaturePadProps {
  /** Called after every stroke, undo and clear with the current PNG data URL, or null when the pad is empty. */
  onChange?: (dataUrl: string | null) => void
  /** Shows a "use Upload instead" button (the keyboard-accessible alternative). */
  onRequestUpload?: () => void
  disabled?: boolean
  height?: number
  ref?: Ref<SignaturePadHandle>
}

const DEFAULT_WIDTH = 2.5

export function SignaturePad({ onChange, onRequestUpload, disabled = false, height = 200, ref }: SignaturePadProps) {
  const { t } = useTranslation('identity')
  const hintId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sizeRef = useRef({ width: 0, height })
  const committed = useRef<Stroke[]>([])
  const active = useRef<Stroke | null>(null)
  const activePointer = useRef<number | null>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [penName, setPenName] = useState<PenColorName>('black')
  const [penWidth, setPenWidth] = useState(DEFAULT_WIDTH)

  const hasSignature = !isEmptySignature(strokes)

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      return
    }
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawStrokes(ctx, active.current ? [...committed.current, active.current] : committed.current)
  }, [])

  const resize = useCallback(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) {
      return
    }
    const dpr = window.devicePixelRatio || 1
    const width = wrap.clientWidth || 300
    sizeRef.current = { width, height }
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    redraw()
  }, [height, redraw])

  useEffect(() => {
    resize()
    let observer: ResizeObserver | null = null
    try {
      if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
        observer = new ResizeObserver(() => resize())
        observer.observe(wrapRef.current)
      }
    } catch {
      observer = null
    }
    window.addEventListener('resize', resize)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [resize])

  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    onChangeRef.current?.(exportStrokesToDataUrl(strokes, sizeRef.current))
  }, [strokes])

  const commit = (next: Stroke[]) => {
    committed.current = next
    setStrokes(next)
    redraw()
  }

  const clear = useCallback(() => {
    active.current = null
    activePointer.current = null
    committed.current = []
    setStrokes([])
    redraw()
  }, [redraw])

  const undo = useCallback(() => {
    if (committed.current.length === 0) {
      return
    }
    const next = committed.current.slice(0, -1)
    committed.current = next
    setStrokes(next)
    redraw()
  }, [redraw])

  useImperativeHandle(
    ref,
    () => ({
      clear,
      undo,
      isEmpty: () => isEmptySignature(committed.current),
      toDataUrl: () => exportStrokesToDataUrl(committed.current, sizeRef.current),
    }),
    [clear, undo],
  )

  const toPoint = (clientX: number, clientY: number): Point => {
    const rect = canvasRef.current?.getBoundingClientRect()
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (disabled || active.current) {
      return
    }
    if (e.pointerType === 'mouse' && e.button !== 0) {
      return
    }
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      // capture is only an optimisation
    }
    activePointer.current = e.pointerId
    active.current = {
      points: [toPoint(e.clientX, e.clientY)],
      color: PEN_COLORS[penName],
      width: penWidth,
    }
    redraw()
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = active.current
    if (!stroke || e.pointerId !== activePointer.current) {
      return
    }
    e.preventDefault()
    const native = e.nativeEvent
    const samples = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : []
    const source = samples.length > 0 ? samples : [native]
    let points = stroke.points
    for (const s of source) {
      points = appendPoint(points, toPoint(s.clientX, s.clientY))
    }
    if (points !== stroke.points) {
      active.current = { ...stroke, points }
      redraw()
    }
  }

  const finish = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = active.current
    if (!stroke || e.pointerId !== activePointer.current) {
      return
    }
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
    } catch {
      // already released
    }
    active.current = null
    activePointer.current = null
    commit([...committed.current, stroke])
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      undo()
    }
  }

  const btn =
    'inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

  return (
    <div className="space-y-3" onKeyDown={onKeyDown}>
      <div
        ref={wrapRef}
        className="relative w-full rounded-lg border-2 border-dashed border-border bg-white overflow-hidden"
        style={{ height }}
      >
        {/* Baseline guide: a DOM overlay, so it is never part of the exported image. */}
        <div className="absolute inset-x-6 pointer-events-none select-none" style={{ top: '72%' }} aria-hidden>
          <div className="border-t border-gray-400" />
          <span className="absolute -top-0 left-0 mt-1 text-xs text-gray-400">{t('signature.pad.signHere')}</span>
          <span className="absolute -top-5 -left-4 text-lg text-gray-400 leading-none">×</span>
        </div>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('signature.pad.canvasLabel')}
          aria-describedby={hintId}
          data-testid="signature-canvas"
          className="absolute inset-0 w-full h-full cursor-crosshair"
          style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finish}
          onPointerCancel={finish}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>

      <p id={hintId} className="text-xs text-muted-foreground">
        {t('signature.pad.hint')}
      </p>
      <p role="status" className="sr-only">
        {hasSignature ? t('signature.pad.captured') : ''}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={undo} disabled={disabled || strokes.length === 0} aria-label={t('signature.pad.undoAria')}>
          <Undo2 className="w-4 h-4" aria-hidden /> {t('signature.pad.undo')}
        </button>
        <button type="button" className={btn} onClick={clear} disabled={disabled || strokes.length === 0} aria-label={t('signature.pad.clearAria')}>
          <Eraser className="w-4 h-4" aria-hidden /> {t('signature.pad.clear')}
        </button>

        <div role="group" aria-label={t('signature.pad.penColor')} className="inline-flex items-center gap-1 ml-1">
          {(Object.keys(PEN_COLORS) as PenColorName[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={penName === name}
              aria-label={t(`signature.pad.pen.${name}`)}
              title={t(`signature.pad.pen.${name}`)}
              onClick={() => setPenName(name)}
              className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                penName === name ? 'border-primary ring-2 ring-primary/30' : 'border-border'
              }`}
              style={{ backgroundColor: PEN_COLORS[name] }}
            />
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-muted-foreground ml-1">
          <span>{t('signature.pad.thickness')}</span>
          <input
            type="range"
            min={1}
            max={6}
            step={0.5}
            value={penWidth}
            onChange={(e) => setPenWidth(Number(e.target.value))}
            aria-label={t('signature.pad.thickness')}
            className="w-28"
          />
        </label>

        {onRequestUpload && (
          <button type="button" className={`${btn} ml-auto`} onClick={onRequestUpload}>
            {t('signature.pad.useUpload')}
          </button>
        )}
      </div>
    </div>
  )
}
