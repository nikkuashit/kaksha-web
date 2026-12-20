/**
 * useStaffAttendance - Custom hooks for staff attendance with geo-selfie check-in/check-out
 */

import { intlLocale } from '@/lib/locale'
import { useState, useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { staffAttendanceApi } from '../services/api/hrApi'
import type {
  StaffAttendance,
  StaffAttendanceCheckInPayload,
  StaffAttendanceCheckOutPayload,
  StaffAttendanceSummary,
  StaffAttendanceStatus,
} from '../types/hr.types'

export function useStaffAttendance() {
  const [todayAttendance, setTodayAttendance] = useState<StaffAttendance | null>(null)
  const [myAttendance, setMyAttendance] = useState<StaffAttendance[]>([])
  const [summary, setSummary] = useState<StaffAttendanceSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [dateRange, setDateRange] = useState<{ start_date?: string; end_date?: string }>({})

  // Check if user has checked in today
  const hasCheckedIn = todayAttendance?.check_in_time != null
  const hasCheckedOut = todayAttendance?.check_out_time != null

  const fetchTodayAttendance = useCallback(async () => {
    try {
      const data = await staffAttendanceApi.getToday()
      // Check if it's a full attendance record or just a response message
      if ('id' in data) {
        setTodayAttendance(data as StaffAttendance)
      } else {
        setTodayAttendance(null)
      }
    } catch (error) {
      console.error('Failed to fetch today attendance:', error)
      setTodayAttendance(null)
    }
  }, [])

  const fetchMyAttendance = useCallback(async (params?: { start_date?: string; end_date?: string }) => {
    setIsLoading(true)
    try {
      const data = await staffAttendanceApi.getMyAttendance(params || dateRange)
      setMyAttendance(data)
    } catch (error) {
      console.error('Failed to fetch my attendance:', error)
      toast.error('Failed to load attendance history')
    } finally {
      setIsLoading(false)
    }
  }, [dateRange])

  const fetchSummary = useCallback(async (params?: { start_date?: string; end_date?: string }) => {
    try {
      const data = await staffAttendanceApi.getSummary(params || dateRange)
      setSummary(data)
    } catch (error) {
      console.error('Failed to fetch attendance summary:', error)
    }
  }, [dateRange])

  const fetchAll = useCallback(async () => {
    setIsLoading(true)
    try {
      await Promise.all([
        fetchTodayAttendance(),
        fetchMyAttendance(dateRange),
        fetchSummary(dateRange),
      ])
    } finally {
      setIsLoading(false)
    }
  }, [fetchTodayAttendance, fetchMyAttendance, fetchSummary, dateRange])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const checkIn = async (data: StaffAttendanceCheckInPayload) => {
    setIsCheckingIn(true)
    try {
      const attendance = await staffAttendanceApi.checkIn(data)
      setTodayAttendance(attendance)
      toast.success('Checked in successfully!')
      return attendance
    } catch (error) {
      const errorMessage = (error as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to check in'
      toast.error(errorMessage)
      throw error
    } finally {
      setIsCheckingIn(false)
    }
  }

  const checkOut = async (data: StaffAttendanceCheckOutPayload) => {
    setIsCheckingOut(true)
    try {
      const attendance = await staffAttendanceApi.checkOut(data)
      setTodayAttendance(attendance)
      toast.success('Checked out successfully!')
      // Refresh summary to update hours worked
      await fetchSummary()
      return attendance
    } catch (error) {
      const errorMessage = (error as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to check out'
      toast.error(errorMessage)
      throw error
    } finally {
      setIsCheckingOut(false)
    }
  }

  const updateDateRange = (start_date?: string, end_date?: string) => {
    setDateRange({ start_date, end_date })
  }

  return {
    // Data
    todayAttendance,
    myAttendance,
    summary,

    // State flags
    isLoading,
    isCheckingIn,
    isCheckingOut,
    hasCheckedIn,
    hasCheckedOut,

    // Actions
    checkIn,
    checkOut,
    refresh: fetchAll,
    refreshToday: fetchTodayAttendance,
    refreshHistory: fetchMyAttendance,
    refreshSummary: fetchSummary,

    // Filters
    dateRange,
    updateDateRange,
  }
}

// Format time for display
export function formatAttendanceTime(dateStr: string | null): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleTimeString(intlLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

// Format date for display
export function formatAttendanceDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Format hours worked
export function formatHoursWorked(hours: number | null): string {
  if (hours == null) return '-'
  const hrs = Math.floor(hours)
  const mins = Math.round((hours - hrs) * 60)
  return `${hrs}h ${mins}m`
}

// Status configuration
export const ATTENDANCE_STATUS_CONFIG: Record<StaffAttendanceStatus, {
  label: string
  variant: 'success' | 'warning' | 'error' | 'info' | 'default'
  color: string
}> = {
  checked_in: { label: 'Checked In', variant: 'info', color: 'blue' },
  checked_out: { label: 'Checked Out', variant: 'success', color: 'green' },
  absent: { label: 'Absent', variant: 'error', color: 'red' },
  on_leave: { label: 'On Leave', variant: 'warning', color: 'orange' },
  half_day: { label: 'Half Day', variant: 'warning', color: 'yellow' },
}

// Get current month date range
export function getCurrentMonthRange(): { start_date: string; end_date: string } {
  const today = new Date()
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)

  return {
    start_date: firstDay.toISOString().split('T')[0],
    end_date: lastDay.toISOString().split('T')[0],
  }
}

// Get date range for last N days
export function getLastNDaysRange(days: number): { start_date: string; end_date: string } {
  const today = new Date()
  const startDate = new Date(today)
  startDate.setDate(startDate.getDate() - days + 1)

  return {
    start_date: startDate.toISOString().split('T')[0],
    end_date: today.toISOString().split('T')[0],
  }
}
