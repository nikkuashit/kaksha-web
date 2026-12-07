import { act, cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IdleTimeoutGuard } from './IdleTimeoutGuard'
import { SIGNOUT_NOTICE_KEY } from '../../lib/idleSession'

const logout = vi.fn().mockResolvedValue(undefined)
const navigate = vi.fn()
let auth = { user: { organization: undefined as unknown }, isAuthenticated: true, logout }
let demo = false

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('../demo/useDemoSession', () => ({ useDemoSession: () => ({ isDemo: demo, role: null }) }))

const MIN = 60_000

describe('IdleTimeoutGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    sessionStorage.clear()
    logout.mockClear()
    navigate.mockClear()
    demo = false
    auth = { user: { organization: undefined }, isAuthenticated: true, logout }
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('shows the warning, Stay signed in dismisses it', () => {
    render(<IdleTimeoutGuard />)
    act(() => { vi.advanceTimersByTime(28 * MIN + 30_000) })
    expect(screen.getByText(/You will be signed out in 01:3\d/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Stay signed in' }))
    expect(screen.queryByText(/You will be signed out in/)).toBeNull()
    expect(logout).not.toHaveBeenCalled()
  })

  it('logs out and redirects to /auth with a message on expiry', async () => {
    render(<IdleTimeoutGuard />)
    await act(async () => { await vi.advanceTimersByTimeAsync(30 * MIN + 1000) })
    expect(logout).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith({ to: '/auth' })
    expect(sessionStorage.getItem(SIGNOUT_NOTICE_KEY)).toBe('You were signed out after 30 minutes of inactivity')
  })

  it('Sign out now logs out immediately', () => {
    render(<IdleTimeoutGuard />)
    act(() => { vi.advanceTimersByTime(29 * MIN) })
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Sign out now' })) })
    expect(logout).toHaveBeenCalledTimes(1)
  })

  it('uses the school setting when present', async () => {
    auth = { ...auth, user: { organization: { settings: { idle_timeout_minutes: 5 } } } }
    render(<IdleTimeoutGuard />)
    await act(async () => { await vi.advanceTimersByTimeAsync(5 * MIN + 1000) })
    expect(logout).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem(SIGNOUT_NOTICE_KEY)).toContain('5 minutes')
  })

  it('demo sessions are exempt', async () => {
    demo = true
    render(<IdleTimeoutGuard />)
    await act(async () => { await vi.advanceTimersByTimeAsync(90 * MIN) })
    expect(logout).not.toHaveBeenCalled()
  })

  it('does nothing when signed out', async () => {
    auth = { ...auth, isAuthenticated: false }
    render(<IdleTimeoutGuard />)
    await act(async () => { await vi.advanceTimersByTimeAsync(90 * MIN) })
    expect(logout).not.toHaveBeenCalled()
  })
})
