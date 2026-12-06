/**
 * Multi-tenant org-slug resolution, shared between app bootstrap (main.tsx)
 * and the super_admin school switcher (AdminLayout).
 *
 * Priority: an explicit super_admin selection (localStorage) > production
 * subdomain > local-dev env var fallback. Mirrors the backend's own
 * priority order in tenants/middleware.py (subdomain > X-Org-Slug header >
 * DEFAULT_DEV_ORG_SLUG) - the localStorage override just lets a super_admin
 * pick which tenant's header gets sent, since they aren't tied to one org.
 */
import axios from 'axios'

const STORAGE_KEY = 'selected_org_slug'

// Schools are served from <slug>.<VITE_TENANT_BASE_DOMAIN>; the bare base
// domain and reserved subdomains carry no tenant. Mirrors
// _resolve_slug_from_host in the API's tenants/middleware.py.
const TENANT_BASE_DOMAIN = (
  (import.meta.env.VITE_TENANT_BASE_DOMAIN as string | undefined) ?? 'kaksha.curiositydesk.com'
).toLowerCase()
const RESERVED_SUBDOMAINS = new Set(['api', 'www', 'app', 'admin', 'static', 'media'])

export function slugFromHostname(hostname: string): string | undefined {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  if (!TENANT_BASE_DOMAIN || !host.endsWith(`.${TENANT_BASE_DOMAIN}`)) return undefined
  const prefix = host.slice(0, -(TENANT_BASE_DOMAIN.length + 1))
  const slug = prefix.split('.').pop()
  return slug && !RESERVED_SUBDOMAINS.has(slug) ? slug : undefined
}

function resolveDefaultOrgSlug(): string | undefined {
  return (
    slugFromHostname(window.location.hostname) ??
    (import.meta.env.VITE_DEV_ORG_SLUG as string | undefined)
  )
}

export function getCurrentOrgSlug(): string | undefined {
  // The stored override is only honoured for a platform super_admin; for
  // anyone else (or a logged-out browser) a leftover value is ignored so a
  // previous session cannot pick the tenant.
  const override =
    localStorage.getItem('userRole') === 'super_admin' ? localStorage.getItem(STORAGE_KEY) : null
  // A demo visitor always talks to the demo school, whatever host/env default applies.
  const demo = localStorage.getItem('demo_mode') === 'true' ? localStorage.getItem('demo_org_slug') : null
  return override || demo || resolveDefaultOrgSlug()
}

export function applyOrgSlugHeader(slug: string | undefined) {
  if (slug) {
    axios.defaults.headers.common['X-Org-Slug'] = slug
  } else {
    delete axios.defaults.headers.common['X-Org-Slug']
  }
}

/** Called once at app bootstrap. */
export function initOrgSlug() {
  applyOrgSlugHeader(getCurrentOrgSlug())
}

/** Called by the super_admin school switcher. Reloads the page so every
 * query/service refetches under the new tenant context, rather than trying
 * to invalidate every cache individually across the whole app. */
export function selectOrgSlug(slug: string) {
  localStorage.setItem(STORAGE_KEY, slug)
  window.location.reload()
}

export function clearSelectedOrgSlug() {
  localStorage.removeItem(STORAGE_KEY)
  window.location.reload()
}
