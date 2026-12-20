import { schoolTodayIso } from '@/lib/locale'
/** Class names and helpers shared by the campus admin pages. */
export const inputClass =
  'w-full px-3 py-2 border border-input rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary'
export const btnPrimary =
  'inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50'
export const btnGhost =
  'inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-50'

export function asList<T>(data: unknown): T[] {
  if (Array.isArray(data)) {return data as T[]}
  const results = (data as { results?: T[] } | null | undefined)?.results
  return Array.isArray(results) ? results : []
}

export function saveBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

export function today(): string {
  return schoolTodayIso()
}
