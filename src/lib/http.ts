/**
 * Shared axios behaviour for the whole app (installed once from main.tsx on
 * the default axios instance, which every service file uses):
 *  - attaches the bearer token and the X-Org-Slug tenant header
 *  - on 401 refreshes the token ONCE (concurrent requests share the single
 *    refresh), retries, and on failure clears the session and sends the user
 *    to /auth
 *  - on the API's 403 `password_change_required` redirects to /change-password
 */
import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { toast } from 'sonner'
import i18n from './i18n'
import { getCurrentOrgSlug } from './orgSlug'
import { getViewingYear, setViewingYear } from './academicYear'
import { clearSchoolTheme, clearSchoolThemeCache } from './schoolTheme'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

const SESSION_KEYS = [
  'token',
  'refreshToken',
  'userRole',
  'userName',
  'studentId',
  'demo_mode',
  'demo_role',
  'demo_org_slug',
  'mustChangePassword',
  'selected_org_slug',
  'acting_group_role',
  'acting_group_id',
  'kaksha.group.selected',
  'kaksha.search.recent',
]

/** Endpoints where a 401 means "bad credentials", not "expired session". */
const AUTH_ENDPOINTS = ['/auth/login/', '/auth/registration/', '/auth/token/refresh/', '/auth/logout/']

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

let redirect: (path: string) => void = (path) => {
  if (window.location.pathname !== path) {
    window.location.assign(path)
  }
}

/** Test hook: replace the hard redirect. */
export function setRedirectHandler(fn: (path: string) => void) {
  redirect = fn
}

/** Removes every piece of client-side session state (tokens, role, tenant and password flags). */
export function clearSession() {
  const slugBefore = getCurrentOrgSlug()
  SESSION_KEYS.forEach((k) => localStorage.removeItem(k))
  setViewingYear(null)
  // Lets the demo banner (kaksha:demo-session-change) disappear without a reload.
  window.dispatchEvent(new Event('kaksha:demo-session-change'))
  const slug = getCurrentOrgSlug()
  if (slug) {
    axios.defaults.headers.common['X-Org-Slug'] = slug
  } else {
    delete axios.defaults.headers.common['X-Org-Slug']
  }
  // The cached school colour goes with the session. When the tenant changed too (a group admin
  // or demo visitor logging out), the old school's colour must not stay on the login page; for
  // the same school its public branding is still loaded, so the page keeps its colour.
  clearSchoolThemeCache()
  if (slug !== slugBefore) {
    clearSchoolTheme()
  }
}

function isAuthEndpoint(url?: string) {
  return !!url && AUTH_ENDPOINTS.some((e) => url.includes(e))
}

let refreshPromise: Promise<string> | null = null

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const refresh = localStorage.getItem('refreshToken')
    refreshPromise = (
      refresh
        ? axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
        : Promise.reject(new Error('No refresh token'))
    )
      .then((res) => {
        const access = res.data?.access as string | undefined
        if (!access) {
          throw new Error('Refresh returned no token')
        }
        localStorage.setItem('token', access)
        if (res.data.refresh) {
          localStorage.setItem('refreshToken', res.data.refresh)
        }
        return access
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

/** The API refuses writes from a group viewer with a 403 whose message mentions read-only access. */
export function isReadOnlyDenial(data: unknown): boolean {
  if (!data || typeof data !== 'object') {
    return false
  }
  const { code, detail, message } = data as { code?: unknown; detail?: unknown; message?: unknown }
  return (
    code === 'read_only' ||
    [detail, message].some((m) => typeof m === 'string' && /read[- ]only/i.test(m))
  )
}

/**
 * With `responseType: 'blob'` an error body arrives as a Blob, so `response.data.code`
 * is undefined. If it holds JSON, replace it with the parsed object so the 403 handlers
 * (and callers inspecting error.response.data) see it like any other error.
 */
async function parseBlobErrorBody(response: { data: unknown }): Promise<void> {
  const body = response.data
  if (typeof Blob === 'undefined' || !(body instanceof Blob)) {
    return
  }
  try {
    const text = await new Promise<string>((resolve, reject) => {
      if (typeof body.text === 'function') {
        body.text().then(resolve, reject)
        return
      }
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
      reader.onerror = () => reject(reader.error ?? new Error('Could not read the response body'))
      reader.readAsText(body)
    })
    response.data = JSON.parse(text)
  } catch {
    // not JSON (e.g. an HTML error page): leave the Blob as it was
  }
}

const installed = new WeakSet<AxiosInstance>()

export function installAuthInterceptors(instance: AxiosInstance = axios) {
  if (installed.has(instance)) {
    return
  }
  installed.add(instance)

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token && !config.headers.has('Authorization')) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    const slug = getCurrentOrgSlug()
    if (slug && !config.headers.has('X-Org-Slug')) {
      config.headers.set('X-Org-Slug', slug)
    }
    // Looking at a past academic year: the API shows that year and refuses changes (see lib/academicYear.ts)
    const viewing = getViewingYear()
    if (viewing && !config.headers.has('X-Academic-Year')) {
      config.headers.set('X-Academic-Year', viewing.id)
    }
    return config
  })

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<{ code?: string; detail?: string }>) => {
      const { response, config } = error
      if (!response || !config) {
        return Promise.reject(error)
      }
      await parseBlobErrorBody(response)

      if (response.status === 403 && response.data?.code === 'password_change_required') {
        localStorage.setItem('mustChangePassword', 'true')
        redirect('/change-password')
        return Promise.reject(error)
      }

      if (response.status === 403 && response.data?.code === 'past_year_read_only') {
        toast.error(response.data.detail || 'This year is closed for changes. Switch back to the current year to edit.', { id: 'past-year-read-only' })
        return Promise.reject(error)
      }

      if (response.status === 403 && isReadOnlyDenial(response.data)) {
        toast.error(i18n.t('groups:readOnly.toast', { defaultValue: 'You have read-only access to this school, so changes are not allowed.' }), {
          id: 'group-read-only',
        })
        return Promise.reject(error)
      }

      const cfg = config as RetriableConfig
      if (
        response.status !== 401 ||
        cfg._retried ||
        isAuthEndpoint(cfg.url) ||
        !localStorage.getItem('token')
      ) {
        return Promise.reject(error)
      }

      cfg._retried = true
      let token: string
      try {
        token = await refreshAccessToken()
      } catch {
        clearSession()
        redirect('/auth')
        return Promise.reject(error)
      }
      cfg.headers.set('Authorization', `Bearer ${token}`)
      try {
        return await instance.request(cfg)
      } catch (retryError) {
        if (axios.isAxiosError(retryError) && retryError.response?.status === 401) {
          clearSession()
          redirect('/auth')
        }
        return Promise.reject(retryError)
      }
    },
  )
}
