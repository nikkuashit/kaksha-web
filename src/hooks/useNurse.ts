import { schoolTodayIso } from '@/lib/locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { nurseApi, type ScreeningInput } from '@/services/api/nurseApi'

const GC_MS = 60_000
const key = (...parts: unknown[]) => ['nurse', ...parts] as const

export function useNurseDashboard() {
  return useQuery({ queryKey: key('dashboard'), queryFn: () => nurseApi.dashboard(), gcTime: GC_MS, retry: false })
}
export function useStudentLookup(search: string) {
  return useQuery({
    queryKey: key('lookup', search), queryFn: () => nurseApi.lookup(search),
    enabled: search.trim().length >= 2, gcTime: GC_MS,
  })
}
export function useScreenings(studentId: string) {
  return useQuery({ queryKey: key('screenings', studentId), queryFn: () => nurseApi.listScreenings(studentId), gcTime: GC_MS })
}
export function useAddScreening(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: ScreeningInput) => nurseApi.addScreening(studentId, b),
    onSuccess: () => qc.invalidateQueries({ queryKey: key('screenings', studentId) }),
  })
}
export function useDeleteScreening(studentId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => nurseApi.deleteScreening(studentId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: key('screenings', studentId) }),
  })
}
export function useMarkVaccinationGiven() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { studentId: string; id: string }) =>
      nurseApi.updateVaccination(v.studentId, v.id, { date_given: schoolTodayIso() }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['nurse'] })
      void qc.invalidateQueries({ queryKey: ['health'] })
    },
  })
}
export function useMarkParentInformed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { studentId: string; visitId: string }) => nurseApi.markParentInformed(v.studentId, v.visitId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['nurse'] })
      void qc.invalidateQueries({ queryKey: ['health'] })
    },
  })
}
