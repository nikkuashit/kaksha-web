/**
 * Product + tenant branding.
 *
 * Kaksha is the product; each school (Organization) has its own display
 * name, served pre-login by the public GET /tenants/branding/ endpoint for
 * whichever tenant the request resolves to (subdomain / X-Org-Slug header,
 * see lib/orgSlug.ts). Use this instead of hardcoding a school's name.
 */
import axios from 'axios'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { SchoolLocale } from './locale'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export const PRODUCT_NAME = 'Kaksha'

export interface Branding {
  product_name: string
  organization: {
    slug: string
    name: string
    location: string
    /** Absolute URL of the school logo, or null when none is set. */
    logo_url?: string | null
    /** Absolute URL of the optional cover picture, or null. */
    cover_url?: string | null
    /** The school's theme colour ('#rrggbb'), or null/absent for the Kaksha default. */
    theme_color?: string | null
    /** Text colour to use on the theme colour ('#ffffff' or '#0f172a'). */
    theme_foreground?: string | null
    /** Country, time zone, language, currency and weekend of the school (see lib/locale.ts). */
    locale?: SchoolLocale | null
  } | null
}

export const BRANDING_QUERY_KEY = ['branding'] as const

const FALLBACK: Branding = { product_name: PRODUCT_NAME, organization: null }

let brandingPromise: Promise<Branding> | null = null

/** Fetches branding once per page load; never rejects (falls back to the product name). */
export function fetchBranding(): Promise<Branding> {
  if (!brandingPromise) {
    brandingPromise = axios
      .get<Branding>(`${API_BASE_URL}/tenants/branding/`)
      .then((res) => res.data)
      .catch(() => {
        brandingPromise = null // allow a retry on the next call
        return FALLBACK
      })
  }
  return brandingPromise
}

/** Forgets the cached branding so the next fetch hits the API (after a logo/cover change). */
export function resetBrandingCache() {
  brandingPromise = null
}

/** The current school's display name, or the product name when no tenant is resolved. */
export async function fetchSchoolName(): Promise<string> {
  const branding = await fetchBranding()
  return branding.organization?.name ?? branding.product_name
}

export function useBranding() {
  const query = useQuery({
    queryKey: BRANDING_QUERY_KEY,
    queryFn: fetchBranding,
    staleTime: Infinity,
  })
  const branding = query.data ?? FALLBACK
  return {
    ...branding,
    schoolName: branding.organization?.name ?? branding.product_name,
    logoUrl: branding.organization?.logo_url ?? null,
    coverUrl: branding.organization?.cover_url ?? null,
    themeColor: branding.organization?.theme_color ?? null,
    themeForeground: branding.organization?.theme_foreground ?? null,
    isLoading: query.isLoading,
  }
}

/** Returns a function that drops the module cache and refetches branding everywhere it is shown. */
export function useRefreshBranding() {
  const qc = useQueryClient()
  return async () => {
    resetBrandingCache()
    await qc.invalidateQueries({ queryKey: BRANDING_QUERY_KEY })
  }
}

/** Login URL to share in credential messages: the current site's origin. */
export function getPortalUrl(): string {
  return window.location.origin
}
