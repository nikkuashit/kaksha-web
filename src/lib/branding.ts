/**
 * Product + tenant branding.
 *
 * Kaksha is the product; each school (Organization) has its own display
 * name, served pre-login by the public GET /tenants/branding/ endpoint for
 * whichever tenant the request resolves to (subdomain / X-Org-Slug header,
 * see lib/orgSlug.ts). Use this instead of hardcoding a school's name.
 */
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export const PRODUCT_NAME = 'Kaksha'

export interface Branding {
  product_name: string
  organization: { slug: string; name: string; location: string } | null
}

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

/** The current school's display name, or the product name when no tenant is resolved. */
export async function fetchSchoolName(): Promise<string> {
  const branding = await fetchBranding()
  return branding.organization?.name ?? branding.product_name
}

export function useBranding() {
  const query = useQuery({
    queryKey: ['branding'],
    queryFn: fetchBranding,
    staleTime: Infinity,
  })
  const branding = query.data ?? FALLBACK
  return {
    ...branding,
    schoolName: branding.organization?.name ?? branding.product_name,
    isLoading: query.isLoading,
  }
}

/** Login URL to share in credential messages: the current site's origin. */
export function getPortalUrl(): string {
  return window.location.origin
}
