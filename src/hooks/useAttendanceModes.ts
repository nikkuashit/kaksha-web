import { useQuery } from '@tanstack/react-query'
import {
  attendanceModesApi,
  type AbsenteeFilters,
  type ChronicAbsenceFilters,
} from '../services/api/attendanceModesApi'

export function useMyPeriods(date: string) {
  return useQuery({
    queryKey: ['attendance-my-periods', date],
    queryFn: () => attendanceModesApi.getMyPeriods(date),
    enabled: !!date,
    staleTime: 0,
  })
}

export function usePeriodRoster(params: { section?: string; date: string; period?: string }) {
  return useQuery({
    queryKey: ['attendance-period-roster', params.section, params.date, params.period],
    queryFn: () =>
      attendanceModesApi.getPeriodRoster({
        section: params.section!,
        date: params.date,
        period: params.period!,
      }),
    enabled: !!params.section && !!params.date && !!params.period,
    staleTime: 0,
  })
}

export function useDaySummary(student: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: ['attendance-day-summary', student, from, to],
    queryFn: () => attendanceModesApi.getDaySummary({ student: student!, from, to }),
    enabled: !!student,
    staleTime: 60 * 1000,
  })
}

export function useAbsentees(filters: AbsenteeFilters, enabled = true) {
  return useQuery({
    queryKey: ['attendance-absentees', filters],
    queryFn: () => attendanceModesApi.getAbsentees(filters),
    enabled,
  })
}

export function useChronicAbsence(filters: ChronicAbsenceFilters) {
  return useQuery({
    queryKey: ['attendance-chronic-absence', filters],
    queryFn: () => attendanceModesApi.getChronicAbsence(filters),
  })
}
