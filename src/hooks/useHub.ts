import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  hubApi,
  type CallOutcome,
  type DeliveryFilters,
  type HubSettingsPatch,
  type MyPreferencesPatch,
  type PolicyPatch,
} from '../services/api/hubApi'

export const HUB_KEYS = {
  settings: ['hub', 'settings'] as const,
  policies: ['hub', 'policies'] as const,
  usage: (period?: string) => ['hub', 'usage', period ?? 'current'] as const,
  health: ['hub', 'health'] as const,
  events: (studentId: string) => ['hub', 'events', studentId] as const,
  deliveries: (f: DeliveryFilters) => ['hub', 'deliveries', f.status ?? '', f.channel ?? '', f.event_type ?? ''] as const,
  callTasks: ['hub', 'call-tasks'] as const,
  myPrefs: ['hub', 'my-preferences'] as const,
}

export const useHubSettings = (enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.settings, queryFn: () => hubApi.getSettings(), retry: false, enabled })

export function useSaveHubSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: HubSettingsPatch) => hubApi.patchSettings(body),
    onSuccess: async (saved) => {
      qc.setQueryData(HUB_KEYS.settings, saved)
      await qc.invalidateQueries({ queryKey: HUB_KEYS.usage() })
    },
  })
}

export const useHubPolicies = (enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.policies, queryFn: () => hubApi.getPolicies(), retry: false, enabled })

export function useSavePolicy() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ eventType, body }: { eventType: string; body: PolicyPatch }) => hubApi.patchPolicy(eventType, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: HUB_KEYS.policies }),
  })
}

export function useResetPolicy() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (eventType: string) => hubApi.resetPolicy(eventType),
    onSuccess: () => qc.invalidateQueries({ queryKey: HUB_KEYS.policies }),
  })
}

export const useHubUsage = (enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.usage(), queryFn: () => hubApi.getUsage(), retry: false, enabled })

export const useHubHealth = (enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.health, queryFn: () => hubApi.getHealth(), retry: false, enabled })

export const useStudentEvents = (studentId: string, enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.events(studentId), queryFn: () => hubApi.listEvents(studentId), retry: false, enabled })

export const useDeliveryLog = (filters: DeliveryFilters, enabled = true) =>
  useQuery({ queryKey: HUB_KEYS.deliveries(filters), queryFn: () => hubApi.listDeliveries(filters), retry: false, enabled })

export function useAcknowledgeDelivery(studentId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => hubApi.acknowledgeDelivery(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['hub', 'deliveries'] })
      if (studentId) {await qc.invalidateQueries({ queryKey: HUB_KEYS.events(studentId) })}
    },
  })
}

export const useCallTasks = () =>
  useQuery({ queryKey: HUB_KEYS.callTasks, queryFn: () => hubApi.listCallTasks(), retry: false, refetchInterval: 60_000 })

export function useCallTaskActions() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: HUB_KEYS.callTasks })
  return {
    claim: useMutation({ mutationFn: (id: string) => hubApi.claimCallTask(id), onSuccess: refresh }),
    complete: useMutation({
      mutationFn: ({ id, notes, outcome }: { id: string; notes: string; outcome: CallOutcome }) =>
        hubApi.completeCallTask(id, { notes, outcome }),
      onSuccess: refresh,
    }),
    reassign: useMutation({
      mutationFn: ({ id, userId }: { id: string; userId: number }) => hubApi.reassignCallTask(id, userId),
      onSuccess: refresh,
    }),
  }
}

export const useMyPreferences = () =>
  useQuery({ queryKey: HUB_KEYS.myPrefs, queryFn: () => hubApi.getMyPreferences(), retry: false })

export function useSaveMyPreferences() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: MyPreferencesPatch) => hubApi.patchMyPreferences(body),
    onSuccess: (saved) => {
      qc.setQueryData(HUB_KEYS.myPrefs, saved)
    },
  })
}
