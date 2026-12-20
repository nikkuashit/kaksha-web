/**
 * Parent Attendance Page
 * View children's attendance history (live data from the parent-dashboard API)
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { useMyChildren, useChildAttendance } from '../../hooks/useParentDashboard'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Clock,
} from 'lucide-react'

export const Route = createFileRoute('/parent/attendance')({
  component: ParentAttendance,
  validateSearch: (search: Record<string, unknown>): { child?: string } => ({
    child: typeof search.child === 'string' ? search.child : undefined,
  }),
})

type DayStatus = 'present' | 'absent' | 'late' | 'excused'

function ParentAttendance() {
  const { child: childParam } = Route.useSearch()
  const [selectedChildId, setSelectedChildId] = useState<string | undefined>(childParam)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const { data: childrenData, isLoading: childrenLoading } = useMyChildren()
  const children = childrenData?.children ?? []
  const activeChildId = selectedChildId ?? children[0]?.id ?? ''

  const { data: attendance, isLoading: attendanceLoading, isError } = useChildAttendance(
    activeChildId,
    { month: currentMonth.getMonth() + 1, year: currentMonth.getFullYear() }
  )

  const attendanceData: Record<number, DayStatus | undefined> = {}
  for (const record of attendance?.records ?? []) {
    const day = new Date(`${record.date}T00:00:00`).getDate()
    attendanceData[day] = record.status as DayStatus
  }

  const count = (status: DayStatus) =>
    Object.values(attendanceData).filter((v) => v === status).length
  const stats = {
    present: count('present'),
    absent: count('absent'),
    late: count('late'),
    excused: count('excused'),
    markedDays: Object.values(attendanceData).filter(Boolean).length,
  }

  const percentage = stats.markedDays > 0
    ? Math.round(((stats.present + stats.late) / stats.markedDays) * 100)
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

    for (const day of weekdays) {
      days.push(
        <div key={`header-${day}`} className="text-center text-xs font-medium text-muted-foreground py-2">
          {day}
        </div>
      )
    }

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="p-2" />)
    }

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
      } else if (status === 'excused') {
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground mt-1">
              View your child's attendance history
            </p>
          </div>
        </div>

        {children.length > 1 && (
          <div className="bg-white rounded-lg border border-border p-4">
            <p className="text-sm font-medium text-muted-foreground mb-3">Select Child</p>
            <div className="flex gap-3">
              {children.map((child) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChildId(child.id)}
                  className={`flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors ${
                    activeChildId === child.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-border hover:border-blue-300'
                  }`}
                >
                  <span className="font-medium text-foreground">{child.name}</span>
                  <span className="text-xs text-muted-foreground">{child.section ?? child.grade}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(childrenLoading || attendanceLoading) && (
          <p className="text-sm text-muted-foreground">Loading attendance…</p>
        )}
        {isError && (
          <p className="text-sm text-red-600">Could not load attendance. Please try again.</p>
        )}
        {!childrenLoading && children.length === 0 && (
          <p className="text-sm text-muted-foreground">No children linked to your account.</p>
        )}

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
            <p className="text-2xl font-bold text-blue-600">{stats.excused}</p>
            <p className="text-sm text-blue-600">Excused</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold text-foreground">
                {currentMonth.toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric' })}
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
              <span className="text-sm text-muted-foreground">Excused</span>
            </div>
          </div>
        </div>
      </div>
    </ParentLayout>
  )
}
