/**
 * Student Attendance Page
 * View personal attendance history and statistics
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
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

type AttendanceStatus = 'present' | 'absent' | 'late' | 'holiday' | null

interface CalendarDay {
  day: number | null
  status: AttendanceStatus
}

export const Route = createFileRoute('/student/attendance')({
  component: StudentAttendance,
})

function StudentAttendance() {
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  // Mock attendance data
  const attendanceStats = {
    totalDays: 100,
    present: 92,
    absent: 5,
    late: 3,
    percentage: 92,
  }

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

    // Add days of the month with mock attendance status
    for (let day = 1; day <= daysInMonth; day++) {
      const isWeekend = new Date(year, month, day).getDay() === 0 || new Date(year, month, day).getDay() === 6
      const isFuture = new Date(year, month, day) > new Date()

      let status: AttendanceStatus = null
      if (!isWeekend && !isFuture) {
        // Mock attendance data
        const random = Math.random()
        if (random > 0.08) {status = 'present'}
        else if (random > 0.03) {status = 'absent'}
        else {status = 'late'}
      } else if (isWeekend) {
        status = 'holiday'
      }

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

  // Recent attendance records
  const recentRecords = [
    { date: 'March 12, 2024', day: 'Tuesday', status: 'present', time: '08:15 AM' },
    { date: 'March 11, 2024', day: 'Monday', status: 'present', time: '08:10 AM' },
    { date: 'March 8, 2024', day: 'Friday', status: 'present', time: '08:20 AM' },
    { date: 'March 7, 2024', day: 'Thursday', status: 'late', time: '08:45 AM' },
    { date: 'March 6, 2024', day: 'Wednesday', status: 'present', time: '08:05 AM' },
    { date: 'March 5, 2024', day: 'Tuesday', status: 'absent', time: '-' },
    { date: 'March 4, 2024', day: 'Monday', status: 'present', time: '08:12 AM' },
  ]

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
            <p className="text-2xl font-bold text-foreground">{attendanceStats.percentage}%</p>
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
                      {record.time !== '-' && (
                        <p className="text-xs text-muted-foreground mt-1">{record.time}</p>
                      )}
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
