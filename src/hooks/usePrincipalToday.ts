import { useQuery } from '@tanstack/react-query'
import { principalTodayApi } from '@/services/api/principalTodayApi'

const MINUTE_MS = 60_000

export const PRINCIPAL_TODAY_KEY = ['principalToday'] as const

/** The principal's one-screen "Today". Refreshes every 2 minutes while the tab is open. */
export function usePrincipalToday() {
  return useQuery({
    queryKey: PRINCIPAL_TODAY_KEY,
    queryFn: () => principalTodayApi.get(),
    staleTime: MINUTE_MS,
    refetchInterval: 2 * MINUTE_MS,
  })
}
