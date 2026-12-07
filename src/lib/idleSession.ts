/**
 * Shared constants / helpers for the idle session timeout (see useIdleTimeout).
 * Cross-tab state lives in localStorage so the `storage` event keeps tabs in sync.
 */
export const DEFAULT_IDLE_TIMEOUT_MINUTES = 30
export const IDLE_WARNING_SECONDS = 120
export const ACTIVITY_KEY = 'kaksha:last-activity'
export const IDLE_LOGOUT_KEY = 'kaksha:idle-logout'
export const SIGNOUT_NOTICE_KEY = 'kaksha:signout-notice'

function positive(n: unknown): number | null {
  const v = typeof n === 'string' ? Number(n) : (n as number)
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null
}

/** School setting > VITE_IDLE_TIMEOUT_MINUTES > 30. */
export function resolveIdleTimeoutMinutes(schoolSetting?: unknown): number {
  return (
    positive(schoolSetting) ??
    positive(import.meta.env.VITE_IDLE_TIMEOUT_MINUTES) ??
    DEFAULT_IDLE_TIMEOUT_MINUTES
  )
}

/** Reads organization.settings.idle_timeout_minutes from the auth user payload, if present. */
export function schoolIdleMinutes(user: unknown): number | undefined {
  const org = (user as { organization?: { settings?: { idle_timeout_minutes?: unknown } } } | null)?.organization
  return positive(org?.settings?.idle_timeout_minutes) ?? undefined
}

export function idleSignOutMessage(minutes: number): string {
  return `You were signed out after ${minutes} minutes of inactivity`
}

export function setSignOutNotice(message: string) {
  try {
    sessionStorage.setItem(SIGNOUT_NOTICE_KEY, message)
  } catch {
    /* storage unavailable */
  }
}

/** The pending notice (not removed: call clearSignOutNotice after showing it). */
export function peekSignOutNotice(): string | null {
  try {
    return sessionStorage.getItem(SIGNOUT_NOTICE_KEY)
  } catch {
    return null
  }
}

export function clearSignOutNotice() {
  try {
    sessionStorage.removeItem(SIGNOUT_NOTICE_KEY)
  } catch {
    /* ignore */
  }
}

export function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
