import { describe, it, expect, beforeEach, beforeAll, vi } from 'vitest'
import axios from 'axios'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { installAuthInterceptors, setRedirectHandler } from './http'

const API = 'http://localhost:8000'
const redirect = vi.fn()

beforeAll(() => {
  installAuthInterceptors()
  setRedirectHandler(redirect)
})

beforeEach(() => {
  redirect.mockClear()
  localStorage.setItem('token', 'old')
  localStorage.setItem('refreshToken', 'r1')
  localStorage.setItem('userRole', 'school_admin')
})

describe('axios interceptors (WEB-AUTH-F13, WEB-TEN-F03)', () => {
  it('attaches bearer token and X-Org-Slug to plain axios calls', async () => {
    let seen: Headers | undefined
    server.use(
      http.get(`${API}/ping/`, ({ request }) => {
        seen = request.headers
        return HttpResponse.json({ ok: true })
      }),
    )
    axios.defaults.headers.common['X-Org-Slug'] = 'springfield'
    await axios.get(`${API}/ping/`)
    expect(seen?.get('authorization')).toBe('Bearer old')
    expect(seen?.get('x-org-slug')).toBe('springfield')
  })

  it('refreshes once on 401, retries with the new token', async () => {
    let refreshCalls = 0
    server.use(
      http.get(`${API}/data/`, ({ request }) =>
        request.headers.get('authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: 1 })
          : HttpResponse.json({}, { status: 401 }),
      ),
      http.post(`${API}/auth/token/refresh/`, () => {
        refreshCalls++
        return HttpResponse.json({ access: 'new' })
      }),
    )
    const res = await axios.get(`${API}/data/`)
    expect(res.data).toEqual({ ok: 1 })
    expect(refreshCalls).toBe(1)
    expect(localStorage.getItem('token')).toBe('new')
    expect(redirect).not.toHaveBeenCalled()
  })

  it('queues concurrent 401s behind a single refresh', async () => {
    let refreshCalls = 0
    server.use(
      http.get(`${API}/a/`, ({ request }) =>
        request.headers.get('authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: 'a' })
          : HttpResponse.json({}, { status: 401 }),
      ),
      http.get(`${API}/b/`, ({ request }) =>
        request.headers.get('authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: 'b' })
          : HttpResponse.json({}, { status: 401 }),
      ),
      http.post(`${API}/auth/token/refresh/`, async () => {
        refreshCalls++
        await new Promise((r) => setTimeout(r, 30))
        return HttpResponse.json({ access: 'new' })
      }),
    )
    const [a, b] = await Promise.all([axios.get(`${API}/a/`), axios.get(`${API}/b/`)])
    expect(a.data.ok).toBe('a')
    expect(b.data.ok).toBe('b')
    expect(refreshCalls).toBe(1)
  })

  it('clears the session and redirects to /auth when refresh fails', async () => {
    localStorage.setItem('mustChangePassword', 'true')
    server.use(
      http.get(`${API}/data/`, () => HttpResponse.json({}, { status: 401 })),
      http.post(`${API}/auth/token/refresh/`, () => HttpResponse.json({}, { status: 401 })),
    )
    await expect(axios.get(`${API}/data/`)).rejects.toBeTruthy()
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(localStorage.getItem('userRole')).toBeNull()
    expect(localStorage.getItem('mustChangePassword')).toBeNull()
    expect(redirect).toHaveBeenCalledWith('/auth')
  })

  it('does not try to refresh a failed login (401 = bad credentials)', async () => {
    let refreshCalls = 0
    server.use(
      http.post(`${API}/auth/login/`, () => HttpResponse.json({}, { status: 401 })),
      http.post(`${API}/auth/token/refresh/`, () => {
        refreshCalls++
        return HttpResponse.json({ access: 'new' })
      }),
    )
    await expect(axios.post(`${API}/auth/login/`, {})).rejects.toBeTruthy()
    expect(refreshCalls).toBe(0)
    expect(redirect).not.toHaveBeenCalled()
  })

  it('redirects to /change-password on 403 password_change_required', async () => {
    server.use(
      http.get(`${API}/data/`, () =>
        HttpResponse.json({ code: 'password_change_required' }, { status: 403 }),
      ),
    )
    await expect(axios.get(`${API}/data/`)).rejects.toBeTruthy()
    expect(localStorage.getItem('mustChangePassword')).toBe('true')
    expect(localStorage.getItem('token')).toBe('old')
    expect(redirect).toHaveBeenCalledWith('/change-password')
  })
})
