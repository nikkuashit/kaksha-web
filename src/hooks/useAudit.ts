import { useQuery } from '@tanstack/react-query'
import { auditService, type AuditFilters } from '../services/api/auditApi'

export const auditKeys = {
  list: (filters: AuditFilters) => ['audit-log', filters] as const,
  loginHistory: (userId: number | string) => ['audit-login-history', userId] as const,
}

export function useAuditLog(filters: AuditFilters) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => auditService.list(filters),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  })
}

export function useLoginHistory(userId: number | string | null) {
  return useQuery({
    queryKey: auditKeys.loginHistory(userId ?? ''),
    queryFn: () => auditService.loginHistory(userId ?? ''),
    enabled: userId !== null,
    staleTime: 15_000,
  })
}
