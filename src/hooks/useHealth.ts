import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { healthApi, type HealthFormValues } from '@/services/api/healthApi'

// Health data is sensitive: never persisted, dropped from memory quickly.
const GC_MS = 60_000
const key = (...parts: unknown[]) => ['health', ...parts] as const

export function useAdminHealthRecord(studentId: string) {
  return useQuery({ queryKey: key('admin', studentId), queryFn: () => healthApi.getRecord(studentId), gcTime: GC_MS, retry: false })
}
export function useSaveAdminHealthRecord(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<HealthFormValues> & { notes_for_staff?: string }) => healthApi.saveRecord(studentId, body),
    onSuccess: (data) => qc.setQueryData(key('admin', studentId), data),
  })
}
export function useVerifyHealthRecord(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => healthApi.verify(studentId),
    onSuccess: (data) => qc.setQueryData(key('admin', studentId), data),
  })
}
export function useVaccinations(studentId: string) {
  return useQuery({ queryKey: key('vacc', studentId), queryFn: () => healthApi.listVaccinations(studentId), gcTime: GC_MS })
}
export function useAddVaccination(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: Parameters<typeof healthApi.addVaccination>[1]) => healthApi.addVaccination(studentId, b),
    onSuccess: () => qc.invalidateQueries({ queryKey: key('vacc', studentId) }),
  })
}
export function useDeleteVaccination(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => healthApi.deleteVaccination(studentId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: key('vacc', studentId) }),
  })
}
export function useSickBay(studentId: string) {
  return useQuery({ queryKey: key('sick', studentId), queryFn: () => healthApi.listSickBay(studentId), gcTime: GC_MS })
}
export function useAddSickBay(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: Parameters<typeof healthApi.addSickBay>[1]) => healthApi.addSickBay(studentId, b),
    onSuccess: () => qc.invalidateQueries({ queryKey: key('sick', studentId) }),
  })
}
export function useMyChildHealth(studentId: string) {
  return useQuery({ queryKey: key('parent', studentId), queryFn: () => healthApi.getMyChildRecord(studentId), gcTime: GC_MS, retry: false })
}
export function useSaveMyChildHealth(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<HealthFormValues>) => healthApi.saveMyChildRecord(studentId, body),
    onSuccess: (data) => qc.setQueryData(key('parent', studentId), data),
  })
}
export function useChildVaccinations(studentId: string) {
  return useVaccinations(studentId)
}
export function useChildSickBay(studentId: string) {
  return useSickBay(studentId)
}
