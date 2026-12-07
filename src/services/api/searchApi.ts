/**
 * Global people search (students / parents / staff) - GET /search/.
 * Pages are searched locally (src/lib/searchPages.ts), not through the API.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export type SearchResultType = 'student' | 'parent' | 'staff'

export interface SearchResult {
  type: SearchResultType
  id: string
  title: string
  subtitle: string
  badge: string
  /** Web route to open; null when the caller has no screen for it. */
  url: string | null
  active: boolean
}

export interface SearchResponse {
  query: string
  limit: number
  types: string[]
  results: SearchResult[]
  counts: Record<string, number>
  detail?: string
}

export const MIN_SEARCH_LENGTH = 2

export const searchService = {
  async search(
    q: string,
    opts: { types?: string[]; limit?: number; includeInactive?: boolean; signal?: AbortSignal } = {},
  ): Promise<SearchResponse> {
    const params: Record<string, string | number> = { q }
    if (opts.types?.length) {params.types = opts.types.join(',')}
    if (opts.limit) {params.limit = opts.limit}
    if (opts.includeInactive) {params.include_inactive = 1}
    const response = await axios.get<SearchResponse>(`${API_BASE_URL}/search/`, { params, signal: opts.signal })
    return response.data
  },
}
