/**
 * Parent Attendance Page
 * View children's attendance history
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import {
  ClipboardCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Clock,
} from 'lucide-react'

export const Route = createFileRoute('/parent/attendance')({
  component: ParentAttendance,
})

function ParentAttendance() {
  const [selectedChild, setSelectedChild] = useState(0)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  // Mock data
  const children = [
    { id: 1, name: 'Aarav Sharma', class: 'Class 10-A' },
    { id: 2, name: 'Ananya Sharma', class: 'Class 7-B' },
  ]

  // Mock attendance data for the month
  const generateAttendanceData = () => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const data: Record<number, 'present' | 'absent' | 'late' | 'holiday' | null> = {}

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      const dayOfWeek = date.getDay()

      // Sundays are holidays
      if (dayOfWeek === 0) {
        data[day] = 'holiday'
      } else if (date > new Date()) {
        data[day] = null // Future dates
      } else {
        // Random attendance for past dates
        const rand = Math.random()
        if (rand > 0.15) data[day] = 'present'
        else if (rand > 0.08) data[day] = 'late'
        else data[day] = 'absent'
      }
    }
    return data
  }

  const attendanceData = generateAttendanceData()

  const stats = {
    present: Object.values(attendanceData).filter(v => v === 'present').length,
    absent: Object.values(attendanceData).filter(v => v === 'absent').length,
    late: Object.values(attendanceData).filter(v => v === 'late').length,
    holidays: Object.values(attendanceData).filter(v => v === 'holiday').length,
    workingDays: Object.values(attendanceData).filter(v => v && v !== 'holiday').length,
  }

  const percentage = stats.workingDays > 0
    ? Math.round(((stats.present + stats.late) / stats.workingDays) * 100)
    : 0

  const changeMonth = (delta: number) => {
    const newDate = new Date(currentMonth)
    newDate.setMonth(newDate.getMonth() + delta)
    setCurrentMonth(newDate)
  }

  const renderCalendar = () => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const days: ReactNode[] = []
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

    // Weekday headers
    for (const day of weekdays) {
      days.push(
        <div key={`header-${day}`} className="text-center text-xs font-medium text-muted-foreground py-2">
          {day}
        </div>
      )
    }

    // Empty cells for days before first day of month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="p-2" />)
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const status = attendanceData[day]
      const isToday =
        day === new Date().getDate() &&
        month === new Date().getMonth() &&
        year === new Date().getFullYear()

      let bgColor = 'bg-muted/30'
      let textColor = 'text-foreground'
      let icon: ReactNode = null

      if (status === 'present') {
        bgColor = 'bg-emerald-100'
        textColor = 'text-emerald-700'
        icon = <Check className="w-3 h-3" />
      } else if (status === 'absent') {
        bgColor = 'bg-red-100'
        textColor = 'text-red-700'
        icon = <X className="w-3 h-3" />
      } else if (status === 'late') {
        bgColor = 'bg-amber-100'
        textColor = 'text-amber-700'
        icon = <Clock className="w-3 h-3" />
      } else if (status === 'holiday') {
        bgColor = 'bg-blue-50'
        textColor = 'text-blue-500'
      }

      days.push(
        <div
          key={`day-${day}`}
          className={`p-2 text-center rounded-lg ${bgColor} ${textColor} ${
            isToday ? 'ring-2 ring-blue-500' : ''
          }`}
        >
          <div className="text-sm font-medium">{day}</div>
          {icon && <div className="flex justify-center mt-1">{icon}</div>}
        </div>
      )
    }

    return days
  }

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground mt-1">
              View your child's attendance history
            </p>
          </div>
        </div>

        {/* Child Selector */}
        {children.length > 1 && (
          <div className="bg-white rounded-lg border border-border p-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Select Child</p>
            <div className="flex gap-3">
              {children.map((child, index) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChild(index)}
                  className={`flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors ${
                    selectedChild === index
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-border hover:border-blue-300'
                  }`}
                >
                  <span className="font-medium text-foreground">{child.name}</span>
                  <span className="text-xs text-muted-foreground">{child.class}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg border border-border p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{percentage}%</p>
            <p className="text-sm text-muted-foreground">Attendance</p>
          </div>
          <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">{stats.present}</p>
            <p className="text-sm text-emerald-600">Present</p>
          </div>
          <div className="bg-red-50 rounded-lg border border-red-200 p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
            <p className="text-sm text-red-600">Absent</p>
          </div>
          <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{stats.late}</p>
            <p className="text-sm text-amber-600">Late</p>
          </div>
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{stats.holidays}</p>
            <p className="text-sm text-blue-600">Holidays</p>
          </div>
        </div>

        {/* Calendar */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold text-foreground">
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => changeMonth(-1)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => changeMonth(1)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-7 gap-2">
              {renderCalendar()}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium text-foreground mb-3">Legend</h3>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-emerald-100 flex items-center justify-center">
                <Check className="w-3 h-3 text-emerald-700" />
              </div>
              <span className="text-sm text-muted-foreground">Present</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-red-100 flex items-center justify-center">
                <X className="w-3 h-3 text-red-700" />
              </div>
              <span className="text-sm text-muted-foreground">Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-amber-100 flex items-center justify-center">
                <Clock className="w-3 h-3 text-amber-700" />
              </div>
              <span className="text-sm text-muted-foreground">Late</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-blue-50" />
              <span className="text-sm text-muted-foreground">Holiday</span>
            </div>
          </div>
        </div>
      </div>
    </ParentLayout>
  )
}
