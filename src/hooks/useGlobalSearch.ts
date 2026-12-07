/** Debounced global search query. The query only fires after the user pauses typing. */
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchService, MIN_SEARCH_LENGTH } from '../services/api/searchApi'

export const SEARCH_DEBOUNCE_MS = 250

export function useDebouncedValue<T>(value: T, delay = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export function useGlobalSearch(query: string, options: { types?: string[]; enabled?: boolean } = {}) {
  const term = query.trim()
  const debounced = useDebouncedValue(term)
  const types = options.types?.join(',') ?? ''
  const active = (options.enabled ?? true) && debounced.length >= MIN_SEARCH_LENGTH
  const result = useQuery({
    queryKey: ['global-search', debounced, types],
    queryFn: ({ signal }) => searchService.search(debounced, { types: options.types, signal }),
    enabled: active,
    staleTime: 30_000,
    retry: false,
  })
  return {
    results: active ? (result.data?.results ?? []) : [],
    // true while the user is still typing (debounce pending) or the request is in flight
    isLoading: active ? result.isFetching : term.length >= MIN_SEARCH_LENGTH && (options.enabled ?? true),
    isError: active && result.isError,
    debouncedQuery: debounced,
    isSettled: active && !result.isFetching && !result.isError && debounced === term,
  }
}
