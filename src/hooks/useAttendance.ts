/**
 * Attendance Hooks
 *
 * Custom hooks for attendance data management using React hooks.
 */

import { useState, useEffect, useCallback } from 'react'
import { attendanceService } from '../services/api/attendanceApi'
import type {
  AttendanceSession,
  AttendanceSettings,
  ClassAttendanceResponse,
  ClassAttendanceStudent,
  BulkAttendancePayload,
  AttendanceDailyAnalytics,
  AttendanceWeeklyAnalytics,
  AttendanceMonthlyAnalytics,
  ClassWiseAnalytics,
  StudentAttendanceReport,
  LowAttendanceAnalytics,
  AttendanceStatus,
} from '../types/attendance.types'

// ===================
// ATTENDANCE SESSIONS
// ===================
interface UseAttendanceSessionsReturn {
  sessions: AttendanceSession[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useAttendanceSessions(): UseAttendanceSessionsReturn {
  const [sessions, setSessions] = useState<AttendanceSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await attendanceService.getSessions({ is_active: true })
      // Handle both paginated and non-paginated responses
      const sessionsData = response.results ?? response ?? []
      setSessions(Array.isArray(sessionsData) ? sessionsData : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch sessions')
      setSessions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSessions()
  }, [fetchSessions])

  return { sessions, loading, error, refresh: fetchSessions }
}

// ===================
// ATTENDANCE SETTINGS
// ===================
interface UseAttendanceSettingsReturn {
  settings: AttendanceSettings | null
  loading: boolean
  error: string | null
  updateSettings: (data: Partial<AttendanceSettings>) => Promise<void>
  refresh: () => Promise<void>
}

export function useAttendanceSettings(): UseAttendanceSettingsReturn {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getSettings()
      setSettings(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch settings')
    } finally {
      setLoading(false)
    }
  }, [])

  const updateSettings = useCallback(async (data: Partial<AttendanceSettings>) => {
    if (!settings) {return}
    try {
      setError(null)
      const updated = await attendanceService.updateSettings(settings.id, data)
      setSettings(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings')
      throw err
    }
  }, [settings])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  return { settings, loading, error, updateSettings, refresh: fetchSettings }
}

// ===================
// CLASS ATTENDANCE
// ===================
interface UseClassAttendanceOptions {
  classId: string
  date: string
  sessionId?: string
}

interface UseClassAttendanceReturn {
  data: ClassAttendanceResponse | null
  students: ClassAttendanceStudent[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  updateStudentStatus: (studentId: string, status: AttendanceStatus) => void
  markAllPresent: () => void
  save: () => Promise<void>
  saving: boolean
  isDirty: boolean
}

export function useClassAttendance(options: UseClassAttendanceOptions): UseClassAttendanceReturn {
  const { classId, date, sessionId } = options
  const [data, setData] = useState<ClassAttendanceResponse | null>(null)
  const [students, setStudents] = useState<ClassAttendanceStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDirty, setIsDirty] = useState(false)

  const fetchAttendance = useCallback(async () => {
    if (!classId || !date) {return}
    try {
      setLoading(true)
      setError(null)
      const response = await attendanceService.getByClass({
        class_id: classId,
        date,
        session_id: sessionId,
      })
      setData(response)
      setStudents(response.students)
      setIsDirty(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch attendance')
    } finally {
      setLoading(false)
    }
  }, [classId, date, sessionId])

  const updateStudentStatus = useCallback((studentId: string, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, status } : s))
    )
    setIsDirty(true)
  }, [])

  const markAllPresent = useCallback(() => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' as AttendanceStatus })))
    setIsDirty(true)
  }, [])

  const save = useCallback(async () => {
    console.log('save() called - classId:', classId, 'date:', date, 'sessionId:', sessionId)
    if (!classId || !date) {
      console.log('save() aborted - missing classId or date')
      return
    }
    try {
      setSaving(true)
      setError(null)

      const payload: BulkAttendancePayload = {
        section_id: classId,
        date,
        session_id: sessionId,
        attendance_records: students
          .filter((s) => s.status !== null)
          .map((s) => ({
            student_id: s.student_id,
            status: s.status!,
            remarks: s.remarks,
          })),
      }

      console.log('Sending payload:', JSON.stringify(payload, null, 2))
      await attendanceService.bulkCreate(payload)
      console.log('Save successful')
      setIsDirty(false)
      await fetchAttendance()
    } catch (err) {
      console.error('Save failed:', err)
      setError(err instanceof Error ? err.message : 'Failed to save attendance')
      throw err
    } finally {
      setSaving(false)
    }
  }, [classId, date, sessionId, students, fetchAttendance])

  useEffect(() => {
    fetchAttendance()
  }, [fetchAttendance])

  return {
    data,
    students,
    loading,
    error,
    refresh: fetchAttendance,
    updateStudentStatus,
    markAllPresent,
    save,
    saving,
    isDirty,
  }
}

// ===================
// ATTENDANCE ANALYTICS
// ===================
interface UseAttendanceAnalyticsReturn {
  daily: AttendanceDailyAnalytics | null
  weekly: AttendanceWeeklyAnalytics | null
  monthly: AttendanceMonthlyAnalytics | null
  classWise: ClassWiseAnalytics | null
  lowAttendance: LowAttendanceAnalytics | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  fetchDaily: (date?: string, classId?: string) => Promise<void>
  fetchWeekly: (date?: string, classId?: string) => Promise<void>
  fetchMonthly: (month?: number, year?: number, classId?: string) => Promise<void>
  fetchClassWise: (dateFrom?: string, dateTo?: string) => Promise<void>
  fetchLowAttendance: (params?: { class_id?: string; threshold?: number }) => Promise<void>
}

export function useAttendanceAnalytics(): UseAttendanceAnalyticsReturn {
  const [daily, setDaily] = useState<AttendanceDailyAnalytics | null>(null)
  const [weekly, setWeekly] = useState<AttendanceWeeklyAnalytics | null>(null)
  const [monthly, setMonthly] = useState<AttendanceMonthlyAnalytics | null>(null)
  const [classWise, setClassWise] = useState<ClassWiseAnalytics | null>(null)
  const [lowAttendance, setLowAttendance] = useState<LowAttendanceAnalytics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDaily = useCallback(async (date?: string, classId?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getDailyAnalytics({ date, class_id: classId })
      setDaily(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch daily analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchWeekly = useCallback(async (date?: string, classId?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getWeeklyAnalytics({ date, class_id: classId })
      setWeekly(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch weekly analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchMonthly = useCallback(async (month?: number, year?: number, classId?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getMonthlyAnalytics({ month, year, class_id: classId })
      setMonthly(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch monthly analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchClassWise = useCallback(async (dateFrom?: string, dateTo?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getClassWiseAnalytics({ date_from: dateFrom, date_to: dateTo })
      setClassWise(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch class-wise analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchLowAttendance = useCallback(async (params?: { class_id?: string; threshold?: number }) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getLowAttendance(params)
      setLowAttendance(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch low attendance data')
    } finally {
      setLoading(false)
    }
  }, [])

  const refresh = useCallback(async () => {
    await Promise.all([
      fetchDaily(),
      fetchWeekly(),
      fetchMonthly(),
      fetchClassWise(),
      fetchLowAttendance(),
    ])
  }, [fetchDaily, fetchWeekly, fetchMonthly, fetchClassWise, fetchLowAttendance])

  return {
    daily,
    weekly,
    monthly,
    classWise,
    lowAttendance,
    loading,
    error,
    refresh,
    fetchDaily,
    fetchWeekly,
    fetchMonthly,
    fetchClassWise,
    fetchLowAttendance,
  }
}

// ===================
// STUDENT ATTENDANCE
// ===================
interface UseStudentAttendanceReturn {
  report: StudentAttendanceReport | null
  loading: boolean
  error: string | null
  fetch: (studentId: string, dateFrom?: string, dateTo?: string) => Promise<void>
}

export function useStudentAttendance(): UseStudentAttendanceReturn {
  const [report, setReport] = useState<StudentAttendanceReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async (studentId: string, dateFrom?: string, dateTo?: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await attendanceService.getStudentAnalytics(studentId, {
        date_from: dateFrom,
        date_to: dateTo,
      })
      setReport(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch student attendance')
    } finally {
      setLoading(false)
    }
  }, [])

  return { report, loading, error, fetch }
}
