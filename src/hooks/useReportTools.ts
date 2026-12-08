import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  isJobActive, reportToolsApi, type AbsenceFilters, type BannerInput, type ExportFormat, type ListDefinition,
  type Watermark,
} from '@/services/api/reportToolsApi'

const SECOND_MS = 1000
const SECONDS_PER_MINUTE = 60
const MINUTE_MS = SECONDS_PER_MINUTE * SECOND_MS
const POLL_ACTIVE_MS = 4 * SECOND_MS
const POLL_IDLE_MS = 2 * MINUTE_MS

export const reportToolsKeys = {
  absence: (f: AbsenceFilters) => ['rt-absence', f] as const,
  settings: ['rt-absence-settings'] as const,
  chronic: ['rt-chronic-summary'] as const,
  flag: (id: string) => ['rt-student-flag', id] as const,
  catalog: ['rt-catalog'] as const,
  saved: ['rt-saved-lists'] as const,
  jobs: ['rt-jobs'] as const,
  banners: ['rt-banners-active'] as const,
  managedBanners: ['rt-banners-managed'] as const,
}

export const useAbsenceReport = (filters: AbsenceFilters) =>
  useQuery({ queryKey: reportToolsKeys.absence(filters), queryFn: () => reportToolsApi.getAbsence(filters) })

export const useAbsenceSettings = () =>
  useQuery({ queryKey: reportToolsKeys.settings, queryFn: () => reportToolsApi.getAbsenceSettings() })

export function useSaveAbsenceSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: Parameters<typeof reportToolsApi.saveAbsenceSettings>[0]) => reportToolsApi.saveAbsenceSettings(v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: reportToolsKeys.settings })
      void qc.invalidateQueries({ queryKey: reportToolsKeys.chronic })
    },
  })
}

export const useChronicSummary = () =>
  useQuery({ queryKey: reportToolsKeys.chronic, queryFn: () => reportToolsApi.getChronicSummary(), staleTime: MINUTE_MS })

export const useStudentChronicFlag = (studentId: string) =>
  useQuery({
    queryKey: reportToolsKeys.flag(studentId),
    queryFn: () => reportToolsApi.getStudentFlag(studentId),
    enabled: !!studentId,
    staleTime: MINUTE_MS,
  })

export const useListCatalog = () =>
  useQuery({ queryKey: reportToolsKeys.catalog, queryFn: () => reportToolsApi.getCatalog(), staleTime: 10 * MINUTE_MS })

export const useSavedLists = () =>
  useQuery({ queryKey: reportToolsKeys.saved, queryFn: () => reportToolsApi.listSaved() })

export function useSaveList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { body: ListDefinition & { name: string; is_shared: boolean }; id?: string }) =>
      reportToolsApi.saveList(v.body, v.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.saved }),
  })
}

export function useDeleteList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: Parameters<typeof reportToolsApi.deleteList>[0]) => reportToolsApi.deleteList(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.saved }),
  })
}

export const usePreviewList = () =>
  useMutation({ mutationFn: (def: ListDefinition) => reportToolsApi.previewList(def) })

/** Every export goes through the queue, so refresh it after one is requested. */
export function useExportAbsence() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { format: ExportFormat; filters: AbsenceFilters; watermark: Watermark }) =>
      reportToolsApi.exportAbsence(v.format, v.filters, v.watermark),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.jobs }),
  })
}

export function useExportList() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { target: { list_id: string } | ListDefinition; format: ExportFormat; watermark: Watermark; title?: string }) =>
      reportToolsApi.exportList(v.target, v.format, v.watermark, v.title),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.jobs }),
  })
}

/** My report jobs. Polls every few seconds while one is queued or running, rarely otherwise. */
export function useReportJobs(enabled = true) {
  return useQuery({
    queryKey: reportToolsKeys.jobs,
    queryFn: () => reportToolsApi.listJobs(),
    enabled,
    refetchInterval: (q) => (q.state.data?.some(isJobActive) ? POLL_ACTIVE_MS : POLL_IDLE_MS),
  })
}

export function useRetryJob() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: Parameters<typeof reportToolsApi.retryJob>[0]) => reportToolsApi.retryJob(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.jobs }),
  })
}

export function useDeleteJob() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: Parameters<typeof reportToolsApi.deleteJob>[0]) => reportToolsApi.deleteJob(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: reportToolsKeys.jobs }),
  })
}

export const useActiveBanners = () =>
  useQuery({
    queryKey: reportToolsKeys.banners,
    queryFn: () => reportToolsApi.getActiveBanners(),
    staleTime: MINUTE_MS,
    refetchInterval: 5 * MINUTE_MS,
    retry: false,
  })

export const useManagedBanners = () =>
  useQuery({ queryKey: reportToolsKeys.managedBanners, queryFn: () => reportToolsApi.listBanners() })

export function useSaveBanner() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { body: BannerInput & { scope?: 'platform' | 'school' }; id?: string }) =>
      reportToolsApi.saveBanner(v.body, v.id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: reportToolsKeys.managedBanners })
      void qc.invalidateQueries({ queryKey: reportToolsKeys.banners })
    },
  })
}

export function useDeleteBanner() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: Parameters<typeof reportToolsApi.deleteBanner>[0]) => reportToolsApi.deleteBanner(v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: reportToolsKeys.managedBanners })
      void qc.invalidateQueries({ queryKey: reportToolsKeys.banners })
    },
  })
}
