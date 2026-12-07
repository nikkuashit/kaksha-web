import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useIdleTimeout } from './useIdleTimeout'
import { ACTIVITY_KEY, IDLE_LOGOUT_KEY, formatMmSs, resolveIdleTimeoutMinutes, schoolIdleMinutes } from '../lib/idleSession'

const MIN = 60_000

function setup(over: Partial<Parameters<typeof useIdleTimeout>[0]> = {}) {
  const onExpire = vi.fn()
  const onRemoteSignOut = vi.fn()
  const hook = renderHook(() =>
    useIdleTimeout({ enabled: true, timeoutMinutes: 30, onExpire, onRemoteSignOut, ...over }),
  )
  return { ...hook, onExpire, onRemoteSignOut }
}

describe('useIdleTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('warns 2 minutes before expiry with a countdown', () => {
    const { result, onExpire } = setup()
    act(() => { vi.advanceTimersByTime(27 * MIN) })
    expect(result.current.warning).toBe(false)
    act(() => { vi.advanceTimersByTime(MIN + 5_000) })
    expect(result.current.warning).toBe(true)
    expect(formatMmSs(result.current.secondsLeft)).toBe('01:55')
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('stay signed in resets the timer', () => {
    const { result, onExpire } = setup()
    act(() => { vi.advanceTimersByTime(29 * MIN) })
    expect(result.current.warning).toBe(true)
    act(() => { result.current.stay() })
    expect(result.current.warning).toBe(false)
    act(() => { vi.advanceTimersByTime(29 * MIN) })
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('activity before the warning pushes the deadline back', () => {
    const { onExpire } = setup()
    act(() => { vi.advanceTimersByTime(20 * MIN) })
    act(() => { window.dispatchEvent(new Event('mousemove')) })
    act(() => { vi.advanceTimersByTime(20 * MIN) })
    expect(onExpire).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(11 * MIN) })
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('expires once after the timeout', () => {
    const { onExpire } = setup({ timeoutMinutes: 1, warningSeconds: 10 })
    act(() => { vi.advanceTimersByTime(61_000) })
    act(() => { vi.advanceTimersByTime(10_000) })
    expect(onExpire).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(IDLE_LOGOUT_KEY)).not.toBeNull()
  })

  it('does nothing when disabled (demo / signed out)', () => {
    const { result, onExpire } = setup({ enabled: false })
    act(() => { vi.advanceTimersByTime(60 * MIN) })
    expect(onExpire).not.toHaveBeenCalled()
    expect(result.current.warning).toBe(false)
  })

  it('activity in another tab keeps this tab alive', () => {
    const { onExpire } = setup()
    act(() => { vi.advanceTimersByTime(25 * MIN) })
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: ACTIVITY_KEY, newValue: String(Date.now()) }))
    })
    act(() => { vi.advanceTimersByTime(25 * MIN) })
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('a sign-out in another tab signs this tab out', () => {
    const { onRemoteSignOut, onExpire } = setup()
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: IDLE_LOGOUT_KEY, newValue: '1' }))
    })
    expect(onRemoteSignOut).toHaveBeenCalledTimes(1)
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('removes listeners and timers on unmount', () => {
    const { unmount, onExpire } = setup()
    const spy = vi.spyOn(window, 'removeEventListener')
    unmount()
    expect(spy).toHaveBeenCalledWith('mousemove', expect.any(Function))
    expect(spy).toHaveBeenCalledWith('storage', expect.any(Function))
    expect(vi.getTimerCount()).toBe(0)
    act(() => { vi.advanceTimersByTime(60 * MIN) })
    expect(onExpire).not.toHaveBeenCalled()
  })
})

describe('idle settings', () => {
  it('prefers the school setting, then env, then 30', () => {
    expect(resolveIdleTimeoutMinutes(15)).toBe(15)
    expect(resolveIdleTimeoutMinutes(undefined)).toBe(30)
    expect(resolveIdleTimeoutMinutes(-5)).toBe(30)
    expect(schoolIdleMinutes({ organization: { settings: { idle_timeout_minutes: 45 } } })).toBe(45)
    expect(schoolIdleMinutes({})).toBeUndefined()
  })
})

