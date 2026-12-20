/**
 * Student Attendance Page
 * View personal attendance history and statistics
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { AttendanceRecord } from '../../types/attendance.types'
import { attendanceService } from '../../services/api/attendanceApi'
import { useAuth } from '../../contexts/AuthContext'
import { DaySummaryCard } from '../../components/attendance/DaySummaryCard'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  ClipboardCheck,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused' | 'holiday' | null

interface CalendarDay {
  day: number | null
  status: AttendanceStatus
}

export const Route = createFileRoute('/student/attendance')({
  component: StudentAttendance,
})

function StudentAttendance() {
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  const { user } = useAuth()
  const studentId = user?.student_id || localStorage.getItem('studentId') || undefined

  const pad = (n: number) => String(n).padStart(2, '0')
  const monthStart = `${selectedMonth.getFullYear()}-${pad(selectedMonth.getMonth() + 1)}-01`
  const monthEnd = `${selectedMonth.getFullYear()}-${pad(selectedMonth.getMonth() + 1)}-${pad(
    new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate()
  )}`

  // Real attendance records for the selected month (the API scopes a student to their own)
  const { data: attendancePage, isLoading, isError } = useQuery({
    queryKey: ['student-attendance', studentId, monthStart],
    queryFn: () =>
      attendanceService.getAttendance({
        student_id: studentId,
        date_from: monthStart,
        date_to: monthEnd,
      }),
  })

  const records = useMemo(
    () => {
      const page = attendancePage as { results?: AttendanceRecord[] } | AttendanceRecord[] | undefined
      return Array.isArray(page) ? page : (page?.results ?? [])
    },
    [attendancePage]
  )

  const statusByDay = useMemo(() => {
    const map = new Map<number, AttendanceStatus>()
    records.forEach((r) => {
      map.set(Number(r.date.split('-')[2]), r.status as AttendanceStatus)
    })
    return map
  }, [records])

  const attendanceStats = useMemo(() => {
    const present = records.filter((r) => r.status === 'present').length
    const absent = records.filter((r) => r.status === 'absent').length
    const late = records.filter((r) => r.status === 'late').length
    const totalDays = records.length
    const percentage = totalDays > 0 ? Math.round(((present + late) / totalDays) * 100) : null
    return { totalDays, present, absent, late, percentage }
  }, [records])

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  // Generate calendar days for the selected month
  const getDaysInMonth = (date: Date): CalendarDay[] => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const firstDayOfMonth = new Date(year, month, 1).getDay()

    const days: CalendarDay[] = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push({ day: null, status: null })
    }

    // Add days of the month with the status recorded by the school (blank if none)
    for (let day = 1; day <= daysInMonth; day++) {
      const isWeekend = new Date(year, month, day).getDay() === 0 || new Date(year, month, day).getDay() === 6
      const status: AttendanceStatus = statusByDay.get(day) ?? (isWeekend ? 'holiday' : null)
      days.push({ day, status })
    }

    return days
  }

  const calendarDays = getDaysInMonth(selectedMonth)

  const previousMonth = () => {
    setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))
  }

  // Most recent records of the selected month
  const recentRecords = [...records]
    .sort((x, y) => y.date.localeCompare(x.date))
    .slice(0, 7)
    .map((r) => {
      const d = new Date(`${r.date}T00:00:00`)
      return {
        date: d.toLocaleDateString(intlLocale(), { month: 'long', day: 'numeric', year: 'numeric' }),
        day: d.toLocaleDateString(intlLocale(), { weekday: 'long' }),
        status: r.status as string,
      }
    })

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Attendance</h1>
          <p className="text-muted-foreground mt-1">Track your attendance history and statistics</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Attendance %</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{attendanceStats.percentage === null ? '-' : `${attendanceStats.percentage}%`}</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Total Days</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{attendanceStats.totalDays}</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Present</span>
            </div>
            <p className="text-2xl font-bold text-emerald-600">{attendanceStats.present}</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Absent</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{attendanceStats.absent}</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Late</span>
            </div>
            <p className="text-2xl font-bold text-amber-600">{attendanceStats.late}</p>
          </div>
        </div>

        <DaySummaryCard studentId={studentId} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar View */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Attendance Calendar</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={previousMonth}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="font-medium text-foreground min-w-32 text-center">
                  {monthNames[selectedMonth.getMonth()]} {selectedMonth.getFullYear()}
                </span>
                <button
                  onClick={nextMonth}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-5">
              {/* Day headers */}
              <div className="grid grid-cols-7 gap-2 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((item, index) => (
                  <div
                    key={index}
                    className={`aspect-square flex items-center justify-center rounded-lg text-sm font-medium ${
                      item.day === null
                        ? ''
                        : item.status === 'present'
                        ? 'bg-emerald-100 text-emerald-700'
                        : item.status === 'absent'
                        ? 'bg-red-100 text-red-700'
                        : item.status === 'late'
                        ? 'bg-amber-100 text-amber-700'
                        : item.status === 'holiday'
                        ? 'bg-gray-100 text-gray-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {item.day}
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-emerald-100" />
                  <span className="text-sm text-muted-foreground">Present</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-100" />
                  <span className="text-sm text-muted-foreground">Absent</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-amber-100" />
                  <span className="text-sm text-muted-foreground">Late</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-gray-100" />
                  <span className="text-sm text-muted-foreground">Holiday</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Records */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Recent Records</h2>
            </div>
            <div className="p-5">
              {isLoading && <p className="text-sm text-muted-foreground">Loading attendance...</p>}
              {isError && (
                <p className="text-sm text-red-600">Could not load your attendance records.</p>
              )}
              {!isLoading && !isError && recentRecords.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No attendance has been recorded for this month yet.
                </p>
              )}
              <div className="space-y-3">
                {recentRecords.map((record, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{record.date}</p>
                      <p className="text-xs text-muted-foreground">{record.day}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                        record.status === 'present'
                          ? 'bg-emerald-100 text-emerald-700'
                          : record.status === 'absent'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
