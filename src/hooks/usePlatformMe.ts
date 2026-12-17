import { useQuery } from '@tanstack/react-query'
import { platformApi } from '../services/api/platformApi'

export const PLATFORM_ME_KEY = ['platform', 'me'] as const

/** Who the signed-in person is in the company console and what they may do (from /platform/me/). */
export function usePlatformMe() {
  return useQuery({ queryKey: PLATFORM_ME_KEY, queryFn: () => platformApi.me(), retry: false })
}
