/**
 * Idle session timeout. Activity (mouse, keyboard, touch, scroll, tab becoming
 * visible) pushes the deadline back; `warningSeconds` before it the hook reports
 * `warning` with a countdown; at the deadline it calls `onExpire` once.
 *
 * Tabs share the last-activity timestamp through localStorage (`storage` event):
 * activity in one tab keeps all alive, and a sign-out in one signs out all.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ACTIVITY_KEY, IDLE_LOGOUT_KEY, IDLE_WARNING_SECONDS } from '../lib/idleSession'

export interface IdleTimeoutOptions {
  enabled: boolean
  timeoutMinutes: number
  warningSeconds?: number
  /** Idle deadline reached in this tab (or sign-out requested). */
  onExpire: () => void
  /** Another tab signed out: clear this tab's session too. */
  onRemoteSignOut?: () => void
}

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'] as const
const WRITE_THROTTLE_MS = 1000

function writeStamp(ts: number) {
  try {
    localStorage.setItem(ACTIVITY_KEY, String(ts))
  } catch {
    /* storage unavailable: this tab still tracks its own activity */
  }
}

export function useIdleTimeout({
  enabled,
  timeoutMinutes,
  warningSeconds = IDLE_WARNING_SECONDS,
  onExpire,
  onRemoteSignOut,
}: IdleTimeoutOptions) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const lastActivity = useRef(Date.now())
  const lastWrite = useRef(0)
  const expired = useRef(false)
  const onExpireRef = useRef(onExpire)
  const onRemoteRef = useRef(onRemoteSignOut)
  onExpireRef.current = onExpire
  onRemoteRef.current = onRemoteSignOut

  const timeoutMs = timeoutMinutes * 60_000
  const warningMs = warningSeconds * 1000

  const touch = useCallback((now = Date.now()) => {
    lastActivity.current = now
    lastWrite.current = now
    writeStamp(now)
    setSecondsLeft(null)
  }, [])

  /** "Stay signed in". */
  const stay = useCallback(() => touch(), [touch])

  const signOutNow = useCallback(() => {
    if (expired.current) {
      return
    }
    expired.current = true
    try {
      localStorage.setItem(IDLE_LOGOUT_KEY, String(Date.now()))
    } catch {
      /* ignore */
    }
    onExpireRef.current()
  }, [])

  useEffect(() => {
    if (!enabled) {
      setSecondsLeft(null)
      return undefined
    }
    expired.current = false
    touch()

    const check = () => {
      if (expired.current) {
        return
      }
      const remaining = lastActivity.current + timeoutMs - Date.now()
      if (remaining <= 0) {
        signOutNow()
      } else if (remaining <= warningMs) {
        setSecondsLeft(remaining / 1000)
      } else {
        setSecondsLeft(null)
      }
    }

    const onActivity = () => {
      const now = Date.now()
      // While the warning is open only the explicit button counts.
      if (lastActivity.current + timeoutMs - now <= warningMs) {
        return
      }
      lastActivity.current = now
      if (now - lastWrite.current >= WRITE_THROTTLE_MS) {
        lastWrite.current = now
        writeStamp(now)
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        check() // a sleeping laptop may be past the deadline already
        onActivity()
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === ACTIVITY_KEY && e.newValue) {
        const ts = Number(e.newValue)
        if (Number.isFinite(ts) && ts > lastActivity.current) {
          lastActivity.current = ts
          check()
        }
      } else if (e.key === IDLE_LOGOUT_KEY && e.newValue && !expired.current) {
        expired.current = true
        onRemoteRef.current?.()
      }
    }

    ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }))
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('storage', onStorage)
    const timer = setInterval(check, 1000)

    return () => {
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, onActivity))
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('storage', onStorage)
      clearInterval(timer)
    }
  }, [enabled, timeoutMs, warningMs, touch, signOutNow])

  return {
    warning: enabled && secondsLeft !== null,
    secondsLeft: secondsLeft ?? 0,
    stay,
    signOutNow,
  }
}
