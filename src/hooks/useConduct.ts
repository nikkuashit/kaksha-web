import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { conductApi, type BehaviourFilters, type BehaviourInput } from '@/services/api/conductApi'

// Counselling data is sensitive: dropped from memory quickly.
const GC_MS = 60_000
const key = (...parts: unknown[]) => ['conduct', ...parts] as const

export function useBehaviourEntries(filters: BehaviourFilters) {
  return useQuery({ queryKey: key('list', filters), queryFn: () => conductApi.list(filters), gcTime: GC_MS, retry: false })
}
export function useBehaviourSummary() {
  return useQuery({ queryKey: key('summary'), queryFn: () => conductApi.summary(), gcTime: GC_MS, retry: false })
}
function useRefresh() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['conduct'] })
}
export function useCreateBehaviour() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (b: BehaviourInput) => conductApi.create(b), onSuccess: refresh })
}
export function useUpdateBehaviour() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: BehaviourInput }) => conductApi.update(id, body),
    onSuccess: refresh,
  })
}
export function useDeleteBehaviour() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (id: string) => conductApi.remove(id), onSuccess: refresh })
}
export function useMyChildBehaviour(studentId: string) {
  return useQuery({ queryKey: key('parent', studentId), queryFn: () => conductApi.myChild(studentId), gcTime: GC_MS, retry: false })
}
