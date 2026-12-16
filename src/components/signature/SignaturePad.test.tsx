import { createRef } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import '@/lib/i18n'
import { SignaturePad, type SignaturePadHandle } from './SignaturePad'

interface MockCtx {
  [key: string]: unknown
  setTransform: ReturnType<typeof vi.fn>
  clearRect: ReturnType<typeof vi.fn>
  fillRect: ReturnType<typeof vi.fn>
  fillText: ReturnType<typeof vi.fn>
  quadraticCurveTo: ReturnType<typeof vi.fn>
}

let ctx: MockCtx
/** Size of every canvas that was exported to PNG, in order. */
let exported: { width: number; height: number }[]

beforeEach(() => {
  exported = []
  ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ctx as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement, type?: string) {
    exported.push({ width: this.width, height: this.height })
    return `data:${type};base64,AAAA`
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true })
})

const down = (el: Element, x: number, y: number, extra: Record<string, unknown> = {}) =>
  fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: y, ...extra })
const move = (el: Element, x: number, y: number, id = 1) =>
  fireEvent.pointerMove(el, { pointerId: id, pointerType: 'mouse', clientX: x, clientY: y })
const up = (el: Element, x: number, y: number) =>
  fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y })

function drawLine(el: Element, from: [number, number], to: [number, number]) {
  down(el, from[0], from[1])
  const steps = 5
  for (let i = 1; i <= steps; i++) {
    move(el, from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps)
  }
  up(el, to[0], to[1])
}

const canvas = () => screen.getByTestId('signature-canvas')

describe('SignaturePad', () => {
  it('has an accessible canvas that blocks page scrolling, plus a "Sign here" guide and a keyboard hint', () => {
    render(<SignaturePad />)
    const c = canvas()
    expect(c.getAttribute('role')).toBe('img')
    expect(c.getAttribute('aria-label')).toMatch(/signature drawing area/i)
    expect((c as HTMLCanvasElement).style.touchAction).toBe('none')
    expect(screen.getByText('Sign here')).toBeTruthy()
    const hint = document.getElementById(c.getAttribute('aria-describedby')!)
    expect(hint?.textContent).toMatch(/Upload tab/)
  })

  it('sizes the canvas for devicePixelRatio and scales the drawing context', () => {
    Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true })
    render(<SignaturePad height={200} />)
    const c = canvas() as HTMLCanvasElement
    expect(c.width).toBe(600) // jsdom has no layout: the 300px fallback width x 2
    expect(c.height).toBe(400)
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0)
  })

  it('redraws at the new size when the window is resized', () => {
    render(<SignaturePad />)
    ctx.setTransform.mockClear()
    window.dispatchEvent(new Event('resize'))
    expect(ctx.setTransform).toHaveBeenCalled()
  })

  it('draws with pointer events, reports a PNG data URL, then undo and clear update it', () => {
    const onChange = vi.fn()
    render(<SignaturePad onChange={onChange} />)
    const c = canvas()
    const undoBtn = screen.getByRole('button', { name: 'Undo the last stroke' }) as HTMLButtonElement
    const clearBtn = screen.getByRole('button', { name: 'Clear the whole signature' }) as HTMLButtonElement
    expect(undoBtn.disabled).toBe(true)
    expect(clearBtn.disabled).toBe(true)

    drawLine(c, [20, 30], [60, 50])
    expect(onChange).toHaveBeenLastCalledWith('data:image/png;base64,AAAA')
    const firstSize = exported[exported.length - 1]!
    expect(ctx.quadraticCurveTo).toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toMatch(/signature captured/i)

    drawLine(c, [20, 100], [260, 160])
    const bothSize = exported[exported.length - 1]!
    expect(bothSize.width).toBeGreaterThan(firstSize.width)

    // Undo removes only the last stroke: the export shrinks back to the first stroke's bounds.
    fireEvent.click(undoBtn)
    expect(exported[exported.length - 1]).toEqual(firstSize)
    expect(onChange).toHaveBeenLastCalledWith('data:image/png;base64,AAAA')

    fireEvent.click(clearBtn)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(clearBtn.disabled).toBe(true)
    expect(undoBtn.disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('Ctrl+Z undoes the last stroke', () => {
    const onChange = vi.fn()
    render(<SignaturePad onChange={onChange} />)
    drawLine(canvas(), [20, 30], [90, 60])
    fireEvent.keyDown(canvas(), { key: 'z', ctrlKey: true })
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('treats an accidental tap as empty', () => {
    const onChange = vi.fn()
    render(<SignaturePad onChange={onChange} />)
    down(canvas(), 40, 40)
    up(canvas(), 40, 40)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('exports a transparent PNG cropped to the ink, without the guide or a background', () => {
    const ref = createRef<SignaturePadHandle>()
    render(<SignaturePad ref={ref} />)
    expect(ref.current?.isEmpty()).toBe(true)
    expect(ref.current?.toDataUrl()).toBeNull()

    drawLine(canvas(), [20, 30], [120, 80])
    expect(ref.current?.isEmpty()).toBe(false)
    exported = []
    ctx.setTransform.mockClear()
    ctx.fillRect.mockClear()
    const url = ref.current?.toDataUrl()
    expect(url).toMatch(/^data:image\/png;base64,/)
    // pen 2.5px: ink 18.75..121.25 x 28.75..81.25, padding 6 -> crop 12,22 116x66, exported at 2x
    expect(exported).toEqual([{ width: 232, height: 132 }])
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, -24, -44)
    expect(ctx.fillRect).not.toHaveBeenCalled() // transparent: no background fill
    expect(ctx.fillText).not.toHaveBeenCalled() // the "Sign here" guide is DOM, never drawn
  })

  it('uses the chosen pen colour and thickness', () => {
    const ref = createRef<SignaturePadHandle>()
    render(<SignaturePad ref={ref} />)
    fireEvent.click(screen.getByRole('button', { name: 'Blue pen' }))
    expect(screen.getByRole('button', { name: 'Blue pen' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Black pen' }).getAttribute('aria-pressed')).toBe('false')
    fireEvent.change(screen.getByLabelText('Thickness'), { target: { value: '5' } })
    drawLine(canvas(), [20, 30], [90, 70])
    expect(ctx.strokeStyle).toBe('#1d3fa8')
    expect(ctx.lineWidth).toBe(5)
  })

  it('ignores the right mouse button, other pointers while drawing, and everything when disabled', () => {
    const onChange = vi.fn()
    const { rerender } = render(<SignaturePad onChange={onChange} />)
    down(canvas(), 20, 20, { button: 2 })
    move(canvas(), 60, 60)
    up(canvas(), 60, 60)
    expect(onChange).not.toHaveBeenCalled()

    down(canvas(), 20, 20)
    move(canvas(), 90, 60, 2) // a second finger
    up(canvas(), 90, 60)
    expect(onChange).toHaveBeenLastCalledWith(null) // only a tap by pointer 1

    rerender(<SignaturePad onChange={onChange} disabled />)
    onChange.mockClear()
    drawLine(canvas(), [10, 10], [100, 80])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('offers the Upload tab as the keyboard-accessible alternative', () => {
    const onRequestUpload = vi.fn()
    render(<SignaturePad onRequestUpload={onRequestUpload} />)
    fireEvent.click(screen.getByRole('button', { name: 'Upload a picture instead' }))
    expect(onRequestUpload).toHaveBeenCalledTimes(1)
  })
})
