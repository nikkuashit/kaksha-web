/** Small shared components for the campus admin pages. */
import type { ReactNode } from 'react'

export function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="block font-medium text-foreground mb-1">{label}</span>
      {children}
      {help && <span className="block text-xs text-muted-foreground mt-1">{help}</span>}
    </label>
  )
}

export function ColourDot({ colour }: { colour: string }) {
  return <span className="inline-block w-3 h-3 rounded-full border border-black/10 align-middle" style={{ backgroundColor: colour }} />
}
