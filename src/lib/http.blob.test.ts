import { describe, it, expect, beforeEach, beforeAll, afterEach, vi } from 'vitest'
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { toast } from 'sonner'
import { installAuthInterceptors, setRedirectHandler } from './http'
import { downloadPdf } from './downloadPdf'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const API = 'http://localhost:8000'
const redirect = vi.fn()
const realAdapter = axios.defaults.adapter

/** Fails every request with `status` and a Blob body (what responseType: 'blob' produces). */
function failWithBlob(status: number, body: string, type = 'application/json') {
  const adapter: AxiosAdapter = (config: InternalAxiosRequestConfig) =>
    Promise.reject(
      new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, {
        status,
        statusText: '',
        headers: {},
        config,
        data: new Blob([body], { type }),
      }),
    )
  axios.defaults.adapter = adapter
}

beforeAll(() => {
  installAuthInterceptors()
  setRedirectHandler(redirect)
})

beforeEach(() => {
  redirect.mockClear()
  vi.mocked(toast.error).mockClear()
  localStorage.setItem('token', 't')
  localStorage.setItem('userRole', 'school_admin')
})

afterEach(() => {
  axios.defaults.adapter = realAdapter
})

describe('403 handlers on blob downloads (S3-14)', () => {
  it('password_change_required in a blob error body still redirects to /change-password', async () => {
    failWithBlob(403, JSON.stringify({ code: 'password_change_required', detail: 'x' }))
    await expect(axios.get(`${API}/dl/`, { responseType: 'blob' })).rejects.toBeTruthy()
    expect(redirect).toHaveBeenCalledWith('/change-password')
    expect(localStorage.getItem('mustChangePassword')).toBe('true')
  })

  it('a read-only denial in a blob body shows the read-only toast', async () => {
    failWithBlob(403, JSON.stringify({ detail: 'Group viewers have read-only access.' }))
    await expect(axios.get(`${API}/dl/`, { responseType: 'blob' })).rejects.toBeTruthy()
    expect(toast.error).toHaveBeenCalledTimes(1)
  })

  it('exposes the parsed JSON body on the rejected error', async () => {
    failWithBlob(403, JSON.stringify({ detail: 'nope', code: 'other' }))
    const err = await axios.get(`${API}/dl/`, { responseType: 'blob' }).catch((e) => e)
    expect(err.response.data).toEqual({ detail: 'nope', code: 'other' })
    expect(redirect).not.toHaveBeenCalled()
  })

  it('leaves a non-JSON blob body alone and still rejects', async () => {
    failWithBlob(403, '<html>boom</html>', 'text/html')
    const err = await axios.get(`${API}/dl/`, { responseType: 'blob' }).catch((e) => e)
    expect(err.response.data instanceof Blob).toBe(true)
    expect(redirect).not.toHaveBeenCalled()
  })

  it('downloadPdf triggers the password-change redirect for a JSON 403', async () => {
    failWithBlob(403, JSON.stringify({ code: 'password_change_required' }))
    await expect(downloadPdf('/pdf/')).rejects.toBeTruthy()
    expect(redirect).toHaveBeenCalledWith('/change-password')
  })
})
