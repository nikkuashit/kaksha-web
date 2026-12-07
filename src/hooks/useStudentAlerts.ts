import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { studentAlertsService, type CustomAlertInput } from '@/services/api/studentAlertsApi'

export const alertKeys = {
  list: (studentId: string) => ['student-alerts', studentId] as const,
  custom: (studentId: string) => ['student-custom-alerts', studentId] as const,
  deleted: ['deleted-students'] as const,
}

export function useStudentAlerts(studentId: string) {
  return useQuery({
    queryKey: alertKeys.list(studentId),
    queryFn: () => studentAlertsService.list(studentId),
    retry: false,
  })
}

export function useCustomAlerts(studentId: string) {
  return useQuery({
    queryKey: alertKeys.custom(studentId),
    queryFn: () => studentAlertsService.listCustom(studentId),
    retry: false,
  })
}

function useRefresh(studentId: string) {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: alertKeys.list(studentId) }),
      qc.invalidateQueries({ queryKey: alertKeys.custom(studentId) }),
    ])
}

export function useCreateCustomAlert(studentId: string) {
  const done = useRefresh(studentId)
  return useMutation({
    mutationFn: (body: CustomAlertInput) => studentAlertsService.createCustom(studentId, body),
    onSuccess: done,
  })
}

export function useUpdateCustomAlert(studentId: string) {
  const done = useRefresh(studentId)
  return useMutation({
    mutationFn: (v: { alertId: string; body: CustomAlertInput }) =>
      studentAlertsService.updateCustom(studentId, v.alertId, v.body),
    onSuccess: done,
  })
}

export function useDeleteCustomAlert(studentId: string) {
  const done = useRefresh(studentId)
  return useMutation({
    mutationFn: (alertId: string) => studentAlertsService.deleteCustom(studentId, alertId),
    onSuccess: done,
  })
}

export function useDeletedStudents(enabled = true) {
  return useQuery({
    queryKey: alertKeys.deleted,
    queryFn: () => studentAlertsService.listDeletedStudents(),
    enabled,
    retry: false,
  })
}

export function useRestoreStudent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (studentId: string) => studentAlertsService.restoreStudent(studentId),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: alertKeys.deleted }),
      qc.invalidateQueries({ queryKey: ['students'] }),
    ]),
  })
}
