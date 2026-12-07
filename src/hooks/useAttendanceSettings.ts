import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  attendanceModesApi,
  type AttendanceMode,
  type AttendanceModeSettingsUpdate,
} from '../services/api/attendanceModesApi'

export const ATTENDANCE_MODE_KEYS = {
  settings: ['attendance-mode-settings'] as const,
}

export function useAttendanceModeSettings() {
  return useQuery({
    queryKey: ATTENDANCE_MODE_KEYS.settings,
    queryFn: () => attendanceModesApi.getSettings(),
    staleTime: 60 * 1000,
  })
}

/** The school's mode. `mode` is undefined until known (loading or failed). */
export function useAttendanceMode(): {
  mode: AttendanceMode | undefined
  isLoading: boolean
  isError: boolean
} {
  const { data, isLoading, isError } = useAttendanceModeSettings()
  return { mode: data?.mode, isLoading, isError }
}

export function useUpdateAttendanceModeSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AttendanceModeSettingsUpdate) => attendanceModesApi.updateSettings(data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ATTENDANCE_MODE_KEYS.settings })
      // Everything attendance-shaped depends on the mode
      void qc.invalidateQueries({ queryKey: ['attendance-my-periods'] })
      void qc.invalidateQueries({ queryKey: ['attendance-day-summary'] })
    },
  })
}
