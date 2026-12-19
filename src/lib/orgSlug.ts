/**
 * Multi-tenant org-slug resolution, shared between app bootstrap (main.tsx)
 * and the super_admin / group_admin school switchers (AdminLayout).
 *
 * Priority: an explicit super_admin selection (localStorage) > production
 * subdomain > local-dev env var fallback. Mirrors the backend's own
 * priority order in tenants/middleware.py (subdomain > X-Org-Slug header >
 * DEFAULT_DEV_ORG_SLUG) - the localStorage override just lets a super_admin
 * pick which tenant's header gets sent, since they aren't tied to one org.
 */
import axios from 'axios'
import { resetSchoolTheme } from './schoolTheme'
import { getLookIn } from './lookIn'

const STORAGE_KEY = 'selected_org_slug'
const GROUP_ROLE_KEY = 'acting_group_role'
const GROUP_ID_KEY = 'acting_group_id'

/** Roles that are not tied to one school and may pick the tenant themselves. */
const SCHOOL_PICKING_ROLES = ['super_admin', 'group_admin']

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
  // A company team member inside a look-in talks to that one school (the API only allows it while the look-in is open).
  const lookIn = getLookIn()
  if (lookIn) {return lookIn.slug}
  // The stored override is only honoured for a platform super_admin or a
  // group_admin (both are school-less); for anyone else (or a logged-out
  // browser) a leftover value is ignored so a previous session cannot pick
  // the tenant.
  const override = SCHOOL_PICKING_ROLES.includes(localStorage.getItem('userRole') ?? '')
    ? localStorage.getItem(STORAGE_KEY)
    : null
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

export type GroupRole = 'owner' | 'viewer'

/** The school a group_admin is currently acting in, or null (also null for other roles). */
export function getActingSchoolSlug(): string | null {
  const lookIn = getLookIn()
  if (lookIn) {return lookIn.slug}
  return localStorage.getItem('userRole') === 'group_admin' ? localStorage.getItem(STORAGE_KEY) : null
}

/** The group role (owner/viewer) the group_admin picked the current school with, if known. */
export function getActingGroupRole(): GroupRole | null {
  const role = localStorage.getItem(GROUP_ROLE_KEY)
  return role === 'owner' || role === 'viewer' ? role : null
}

/** The id of the group that owns the school a group_admin is acting in, if known. */
export function getActingGroupId(): string | null {
  return localStorage.getItem(GROUP_ID_KEY)
}

/** Called by the school switchers. Sets the tenant and does a full page load
 * (reload, or navigation to `to`) so every query/service refetches under the
 * new tenant context, rather than trying to invalidate every cache
 * individually across the whole app. */
export function selectOrgSlug(
  slug: string,
  opts: { to?: string; groupRole?: GroupRole; groupId?: string | number } = {},
) {
  // The previous school's colour must not linger on (or flash in) the next school.
  resetSchoolTheme()
  localStorage.setItem(STORAGE_KEY, slug)
  if (opts.groupRole) {
    localStorage.setItem(GROUP_ROLE_KEY, opts.groupRole)
  } else {
    localStorage.removeItem(GROUP_ROLE_KEY)
  }
  if (opts.groupId !== undefined && opts.groupId !== null) {
    localStorage.setItem(GROUP_ID_KEY, String(opts.groupId))
  } else {
    localStorage.removeItem(GROUP_ID_KEY)
  }
  applyOrgSlugHeader(slug)
  if (opts.to) {
    window.location.assign(opts.to)
  } else {
    window.location.reload()
  }
}

/** Forgets the selected school (e.g. group_admin 'Back to group'). Full page load to `to`, or reload. */
export function clearSelectedOrgSlug(to?: string) {
  resetSchoolTheme()
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem(GROUP_ROLE_KEY)
  localStorage.removeItem(GROUP_ID_KEY)
  applyOrgSlugHeader(resolveDefaultOrgSlug())
  if (to) {
    window.location.assign(to)
  } else {
    window.location.reload()
  }
}
