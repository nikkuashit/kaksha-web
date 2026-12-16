import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { ACCEPT_ATTR } from '../../lib/imageValidation'

interface ImageDropZoneProps {
  onFile: (file: File) => void
  buttonLabel: string
  /** Accessible name of the hidden file input. */
  inputLabel: string
  dropHint: string
  disabled?: boolean
  /** Preview / current picture, shown inside the zone. */
  children?: ReactNode
  testId?: string
}

/** Click-or-drag picker for one image. Validation is the caller's job (it knows the limits). */
export function ImageDropZone({ onFile, buttonLabel, inputLabel, dropHint, disabled = false, children, testId }: ImageDropZoneProps) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    if (disabled) {
      return
    }
    const file = e.dataTransfer?.files?.[0]
    if (file) {
      onFile(file)
    }
  }

  return (
    <div
      data-testid={testId}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) {
          setDragging(true)
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`rounded-lg border-2 border-dashed p-3 space-y-3 transition-colors ${
        dragging ? 'border-primary bg-primary/5' : 'border-border'
      }`}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => input.current?.click()}
          className="inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[36px] bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          <Upload className="w-4 h-4" aria-hidden /> {buttonLabel}
        </button>
        <span className="text-xs text-muted-foreground">{dropHint}</span>
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT_ATTR}
        aria-label={inputLabel}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) {
            onFile(file)
          }
        }}
      />
    </div>
  )
}
