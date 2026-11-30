/**
 * Admission draft persistence (localStorage, scoped per user).
 * Never stores credentials (password-like fields) or the photo.
 */
import type { ExistingParent } from './admissionTypes'

const PREFIX = 'kaksha:admission-draft:v1:'
const SENSITIVE = /pass(word)?|pwd|secret|token|credential|otp/i
// Fields that are present in form state but should not be treated as user input
const IGNORED_FOR_CONTENT = new Set(['parent_option', 'academic_year'])

export interface AdmissionDraft {
  values: Record<string, unknown>
  step: number
  selectedParent: ExistingParent | null
  savedAt: number
}

export function draftKey(userId: string | number | null | undefined): string | null {
  return userId === null || userId === undefined || userId === '' ? null : `${PREFIX}${userId}`
}

export function stripSensitive(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    if (SENSITIVE.test(k)) continue
    if (v instanceof File || v instanceof Blob) continue
    out[k] = v
  }
  return out
}

export function hasMeaningfulContent(values: Record<string, unknown>): boolean {
  return Object.entries(values).some(
    ([k, v]) => !IGNORED_FOR_CONTENT.has(k) && typeof v === 'string' && v.trim() !== '',
  )
}

export function saveDraft(key: string | null, draft: Omit<AdmissionDraft, 'savedAt'>): void {
  if (!key) return
  try {
    const clean = stripSensitive(draft.values)
    if (!hasMeaningfulContent(clean)) {
      localStorage.removeItem(key)
      return
    }
    localStorage.setItem(key, JSON.stringify({ ...draft, values: clean, savedAt: Date.now() }))
  } catch {
    // storage full or unavailable: drafts are best-effort
  }
}

export function loadDraft(key: string | null): AdmissionDraft | null {
  if (!key) return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AdmissionDraft
    if (!parsed || typeof parsed !== 'object' || !parsed.values) return null
    parsed.values = stripSensitive(parsed.values)
    return hasMeaningfulContent(parsed.values) ? parsed : null
  } catch {
    return null
  }
}

export function clearDraft(key: string | null): void {
  if (!key) return
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}
