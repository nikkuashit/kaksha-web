import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { AuthProvider, useAuth } from './AuthContext'
import { authService } from '@/services/api/authService'

const API = 'http://localhost:8000'
const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>

const loginBody = (role?: string) => ({
  access: 'a',
  refresh: 'r',
  user: {
    pk: 1, username: 'u', email: 'u@x.com', first_name: 'U', last_name: 'X',
    is_staff: true, is_superuser: false, ...(role ? { role } : {}),
  },
})

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('auth session hardening', () => {
  it.each([[undefined], ['hacker']])(
    'WEB-AUTH-U05: login with role %s is rejected, not downgraded to student',
    async (role) => {
      server.use(http.post(`${API}/auth/login/`, () => HttpResponse.json(loginBody(role))))
      const { result } = renderHook(() => useAuth(), { wrapper })
      await waitFor(() => expect(result.current.isLoading).toBe(false))
      await act(async () => {
        await expect(result.current.login({ email: 'u', password: 'p' })).rejects.toThrow(/role/i)
      })
      expect(result.current.isAuthenticated).toBe(false)
      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('userRole')).toBeNull()
    },
  )

  it('WEB-AUTH-U05: an unknown cached role is not trusted on startup', async () => {
    localStorage.setItem('token', 't')
    localStorage.setItem('userRole', 'hacker')
    localStorage.setItem('userName', 'X')
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isAuthenticated).toBe(false)
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('WEB-AUTH-F11: logout clears tenant override and password flag', async () => {
    localStorage.setItem('token', 't')
    localStorage.setItem('selected_org_slug', 'school-a')
    localStorage.setItem('mustChangePassword', 'true')
    localStorage.setItem('userRole', 'super_admin')
    await authService.logout()
    expect(localStorage.getItem('selected_org_slug')).toBeNull()
    expect(localStorage.getItem('mustChangePassword')).toBeNull()
    expect(localStorage.getItem('userRole')).toBeNull()
  })

  it('WEB-AUTH-F14: failed session validation clears stale tokens', async () => {
    localStorage.setItem('token', 'stale')
    localStorage.setItem('refreshToken', 'stale-r')
    localStorage.setItem('userRole', 'school_admin')
    localStorage.setItem('userName', 'Old Admin')
    server.use(
      http.get(`${API}/auth/user/`, () => HttpResponse.json({}, { status: 500 })),
    )
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let ok = true
    await act(async () => {
      ok = await result.current.validateSession()
    })
    expect(ok).toBe(false)
    expect(result.current.isAuthenticated).toBe(false)
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('userRole')).toBeNull()
  })

  it('keeps the session on the API password_change_required 403', async () => {
    localStorage.setItem('token', 't')
    localStorage.setItem('userRole', 'school_staff')
    localStorage.setItem('userName', 'Teach')
    server.use(
      http.get(`${API}/auth/user/`, () =>
        HttpResponse.json({ code: 'password_change_required' }, { status: 403 }),
      ),
    )
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let ok = false
    await act(async () => {
      ok = await result.current.validateSession()
    })
    expect(ok).toBe(true)
    expect(localStorage.getItem('token')).toBe('t')
    expect(localStorage.getItem('mustChangePassword')).toBe('true')
  })
})
