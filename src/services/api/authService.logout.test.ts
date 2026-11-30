import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { authService } from './authService'

describe('authService.logout', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('sends the refresh token so the API can revoke it, then clears the session', async () => {
    localStorage.setItem('token', 'access-123')
    localStorage.setItem('refreshToken', 'refresh-456')
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })

    await authService.logout()

    expect(post).toHaveBeenCalledTimes(1)
    const [url, body, config] = post.mock.calls[0] as [string, { refresh: string }, { headers: Record<string, string> }]
    expect(url).toMatch(/\/auth\/logout\/$/)
    expect(body).toEqual({ refresh: 'refresh-456' })
    expect(config.headers.Authorization).toBe('Bearer access-123')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
  })

  it('still clears the session when the API call fails', async () => {
    localStorage.setItem('token', 'access-123')
    localStorage.setItem('refreshToken', 'refresh-456')
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('network'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await authService.logout()

    expect(localStorage.getItem('token')).toBeNull()
  })
})
