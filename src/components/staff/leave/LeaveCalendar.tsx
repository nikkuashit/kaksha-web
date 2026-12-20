/**
 * LeaveCalendar - Calendar view for leave management
 *
 * Features:
 * - Monthly calendar view with leave days marked
 * - Color-coded leave types with legend
 * - Holidays and vacation days shown
 * - Tap date to apply for leave (applyable types)
 * - Shows both approved and pending leaves
 * - Compact and full view modes
 */

import { intlLocale } from '@/lib/locale'
import { useState, useMemo, useCallback } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sun,
  Gift,
  X,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { toLocalIso } from '../../../lib/attendanceDates'
import type { LeaveRequest, LeaveType, Holiday } from '../../../types/hr.types'

export interface CalendarDay {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isWeekend: boolean
  leaves: LeaveRequest[]
  holidays: Holiday[]
}

export interface LeaveCalendarProps {
  leaves: LeaveRequest[]
  holidays: Holiday[]
  leaveTypes: LeaveType[]
  onDateClick?: (date: Date) => void
  onApplyLeave?: (date: Date, leaveType: LeaveType) => void
  compact?: boolean
  className?: string
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}

function isDateInRange(date: Date, startDate: string, endDate: string): boolean {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const start = new Date(startDate)
  const end = new Date(endDate)
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)
  return d >= start && d <= end
}

function getStatusColor(status: LeaveRequest['status']): string {
  switch (status) {
    case 'approved':
      return 'bg-green-500'
    case 'pending':
      return 'bg-yellow-500'
    case 'rejected':
      return 'bg-red-500'
    case 'cancelled':
      return 'bg-gray-400'
    default:
      return 'bg-blue-500'
  }
}

export function LeaveCalendar({
  leaves,
  holidays,
  leaveTypes,
  onDateClick,
  onApplyLeave,
  compact = false,
  className,
}: LeaveCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showApplyModal, setShowApplyModal] = useState(false)

  // Get applyable leave types only
  const applyableLeaveTypes = useMemo(
    () => leaveTypes.filter((lt) => lt.is_applyable && lt.is_active),
    [leaveTypes]
  )

  // Generate calendar days for current month
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const today = new Date()

    // First day of the month
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    // Start from the Sunday before or on the first day
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - startDate.getDay())

    // End on the Saturday after or on the last day
    const endDate = new Date(lastDay)
    endDate.setDate(endDate.getDate() + (6 - endDate.getDay()))

    const days: CalendarDay[] = []
    const current = new Date(startDate)

    while (current <= endDate) {
      const date = new Date(current)
      // Local y-m-d: toISOString() is UTC and shifts the day back for zones ahead of UTC (IST)
      const dateStr = toLocalIso(date)

      // Find leaves for this date
      const dayLeaves = leaves.filter((leave) =>
        isDateInRange(date, leave.start_date, leave.end_date)
      )

      // Find holidays for this date
      const dayHolidays = holidays.filter((holiday) => holiday.date === dateStr)

      days.push({
        date,
        isCurrentMonth: date.getMonth() === month,
        isToday: isSameDay(date, today),
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        leaves: dayLeaves,
        holidays: dayHolidays,
      })

      current.setDate(current.getDate() + 1)
    }

    return days
  }, [currentDate, leaves, holidays])

  // Navigation handlers
  const goToPreviousMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  // Handle date click
  const handleDateClick = useCallback(
    (day: CalendarDay) => {
      setSelectedDate(day.date)
      onDateClick?.(day.date)

      // If no leaves/holidays and we have applyable types, show apply modal
      if (
        day.leaves.length === 0 &&
        day.holidays.length === 0 &&
        !day.isWeekend &&
        applyableLeaveTypes.length > 0 &&
        onApplyLeave
      ) {
        setShowApplyModal(true)
      }
    },
    [onDateClick, applyableLeaveTypes, onApplyLeave]
  )

  // Handle apply leave selection
  const handleApplyLeave = (leaveType: LeaveType) => {
    if (selectedDate && onApplyLeave) {
      onApplyLeave(selectedDate, leaveType)
      setShowApplyModal(false)
      setSelectedDate(null)
    }
  }

  // Legend items
  const legendItems = useMemo(() => {
    const items: { color: string; label: string; icon?: typeof CheckCircle2 }[] = []

    // Add leave type colors that are used
    const usedLeaveTypes = new Set(leaves.map((l) => l.leave_type))
    leaveTypes
      .filter((lt) => usedLeaveTypes.has(lt.id))
      .forEach((lt) => {
        items.push({ color: lt.color, label: lt.name })
      })

    // Add status indicators
    items.push({ color: 'bg-yellow-500', label: 'Pending', icon: Clock })
    items.push({ color: 'bg-green-500', label: 'Approved', icon: CheckCircle2 })

    // Add holiday indicator
    if (holidays.length > 0) {
      items.push({ color: 'bg-purple-500', label: 'Holiday', icon: Gift })
    }

    return items
  }, [leaves, holidays, leaveTypes])

  // Render compact version
  if (compact) {
    return (
      <div className={cn('bg-white rounded-lg border border-border p-4', className)}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span className="font-medium text-sm">Leave Calendar</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
        </div>

        {/* Mini calendar grid */}
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {DAYS_OF_WEEK.map((day) => (
            <div key={day} className="text-[10px] text-muted-foreground font-medium py-1">
              {day[0]}
            </div>
          ))}
          {calendarDays.map((day, index) => {
            const hasLeave = day.leaves.length > 0
            const hasHoliday = day.holidays.length > 0
            const leaveColor = hasLeave ? day.leaves[0].leave_type_color : null

            return (
              <div
                key={index}
                className={cn(
                  'aspect-square flex items-center justify-center text-[10px] rounded-sm',
                  !day.isCurrentMonth && 'text-muted-foreground/50',
                  day.isToday && 'ring-1 ring-emerald-500 font-bold',
                  day.isWeekend && day.isCurrentMonth && 'bg-gray-50',
                  hasHoliday && 'bg-purple-100',
                  hasLeave && !hasHoliday && 'text-white'
                )}
                style={hasLeave && !hasHoliday ? { backgroundColor: leaveColor || undefined } : undefined}
              >
                {day.date.getDate()}
              </div>
            )
          })}
        </div>

        {/* Quick stats */}
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border text-xs">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>{leaves.filter((l) => l.status === 'approved').length} approved</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-yellow-500" />
            <span>{leaves.filter((l) => l.status === 'pending').length} pending</span>
          </div>
        </div>
      </div>
    )
  }

  // Full calendar view
  return (
    <div className={cn('bg-white rounded-lg border border-border', className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <button
            onClick={goToPreviousMonth}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold min-w-[180px] text-center">
            {MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button
            onClick={goToNextMonth}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={goToToday}
            className="px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
          >
            Today
          </button>
          {applyableLeaveTypes.length > 0 && onApplyLeave && (
            <button
              onClick={() => {
                setSelectedDate(new Date())
                setShowApplyModal(true)
              }}
              className="px-3 py-1.5 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Apply Leave
            </button>
          )}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className="text-center text-sm font-medium text-muted-foreground py-2"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar cells */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, index) => {
            const hasLeaves = day.leaves.length > 0
            const hasHolidays = day.holidays.length > 0
            const isSelected = selectedDate && isSameDay(day.date, selectedDate)

            return (
              <div
                key={index}
                onClick={() => handleDateClick(day)}
                className={cn(
                  'min-h-[80px] p-1.5 border rounded-lg cursor-pointer transition-all',
                  day.isCurrentMonth
                    ? 'bg-white border-border hover:border-emerald-300'
                    : 'bg-gray-50/50 border-transparent',
                  day.isToday && 'ring-2 ring-emerald-500 ring-offset-1',
                  day.isWeekend && day.isCurrentMonth && 'bg-gray-50',
                  isSelected && 'ring-2 ring-emerald-400',
                  hasHolidays && 'bg-purple-50 border-purple-200'
                )}
              >
                {/* Date number */}
                <div
                  className={cn(
                    'text-sm font-medium mb-1',
                    !day.isCurrentMonth && 'text-muted-foreground/50',
                    day.isToday && 'text-emerald-600'
                  )}
                >
                  {day.date.getDate()}
                </div>

                {/* Holidays */}
                {hasHolidays && (
                  <div className="mb-1">
                    {day.holidays.slice(0, 1).map((holiday) => (
                      <div
                        key={holiday.id}
                        className="text-[10px] px-1 py-0.5 rounded bg-purple-100 text-purple-700 truncate flex items-center gap-0.5"
                        title={holiday.name}
                      >
                        <Gift className="w-2.5 h-2.5 flex-shrink-0" />
                        <span className="truncate">{holiday.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Leaves */}
                {hasLeaves && (
                  <div className="space-y-0.5">
                    {day.leaves.slice(0, 2).map((leave) => (
                      <div
                        key={leave.id}
                        className={cn(
                          'text-[10px] px-1 py-0.5 rounded text-white truncate flex items-center gap-0.5'
                        )}
                        style={{ backgroundColor: leave.leave_type_color }}
                        title={`${leave.leave_type_name} (${leave.status})`}
                      >
                        {leave.status === 'pending' && (
                          <Clock className="w-2.5 h-2.5 flex-shrink-0" />
                        )}
                        {leave.status === 'approved' && (
                          <CheckCircle2 className="w-2.5 h-2.5 flex-shrink-0" />
                        )}
                        <span className="truncate">{leave.leave_type_name}</span>
                      </div>
                    ))}
                    {day.leaves.length > 2 && (
                      <div className="text-[10px] text-muted-foreground">
                        +{day.leaves.length - 2} more
                      </div>
                    )}
                  </div>
                )}

                {/* Weekend indicator */}
                {day.isWeekend && !hasLeaves && !hasHolidays && day.isCurrentMonth && (
                  <div className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <Sun className="w-2.5 h-2.5" />
                    Off
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 pb-4">
        <div className="flex flex-wrap items-center gap-4 p-3 bg-muted/30 rounded-lg text-xs">
          <span className="font-medium text-muted-foreground">Legend:</span>
          {legendItems.map((item, index) => (
            <div key={index} className="flex items-center gap-1.5">
              <div
                className={cn('w-3 h-3 rounded', item.color.startsWith('bg-') ? item.color : '')}
                style={!item.color.startsWith('bg-') ? { backgroundColor: item.color } : undefined}
              />
              {item.icon && <item.icon className="w-3 h-3 text-muted-foreground" />}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Apply Leave Modal */}
      {showApplyModal && selectedDate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">Apply Leave</h3>
              <button
                onClick={() => {
                  setShowApplyModal(false)
                  setSelectedDate(null)
                }}
                className="p-1 hover:bg-muted rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-muted-foreground mb-4">
              Select leave type for{' '}
              <span className="font-medium text-foreground">
                {selectedDate.toLocaleDateString(intlLocale(), {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </p>

            <div className="space-y-2">
              {applyableLeaveTypes.map((leaveType) => (
                <button
                  key={leaveType.id}
                  onClick={() => handleApplyLeave(leaveType)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:bg-muted/50 transition-colors text-left"
                >
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: leaveType.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{leaveType.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {leaveType.is_paid ? 'Paid' : 'Unpaid'}
                      {leaveType.requires_document && ' • Document required'}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {applyableLeaveTypes.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No leave types available to apply</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Compact calendar card for dashboard
export interface LeaveCalendarCardProps {
  leaves: LeaveRequest[]
  holidays: Holiday[]
  className?: string
  onViewMore?: () => void
}

export function LeaveCalendarCard({
  leaves,
  holidays,
  className,
  onViewMore,
}: LeaveCalendarCardProps) {
  const today = new Date()
  const currentMonth = today.getMonth()
  const currentYear = today.getFullYear()

  // Filter to current month
  const monthLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const start = new Date(leave.start_date)
      const end = new Date(leave.end_date)
      return (
        (start.getMonth() === currentMonth && start.getFullYear() === currentYear) ||
        (end.getMonth() === currentMonth && end.getFullYear() === currentYear)
      )
    })
  }, [leaves, currentMonth, currentYear])

  const monthHolidays = useMemo(() => {
    return holidays.filter((holiday) => {
      const date = new Date(holiday.date)
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear
    })
  }, [holidays, currentMonth, currentYear])

  const upcomingLeaves = monthLeaves
    .filter((l) => new Date(l.start_date) >= today)
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
    .slice(0, 3)

  const upcomingHolidays = monthHolidays
    .filter((h) => new Date(h.date) >= today)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 2)

  return (
    <div className={cn('bg-white rounded-lg border border-border p-4', className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Leave Calendar</h3>
            <p className="text-xs text-muted-foreground">
              {MONTH_NAMES[currentMonth]} {currentYear}
            </p>
          </div>
        </div>
        {onViewMore && (
          <button
            onClick={onViewMore}
            className="text-xs text-emerald-600 hover:underline"
          >
            View all
          </button>
        )}
      </div>

      {/* Upcoming holidays */}
      {upcomingHolidays.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-muted-foreground mb-2">Upcoming Holidays</p>
          <div className="space-y-1.5">
            {upcomingHolidays.map((holiday) => (
              <div
                key={holiday.id}
                className="flex items-center gap-2 text-sm bg-purple-50 rounded-lg px-3 py-2"
              >
                <Gift className="w-4 h-4 text-purple-600 flex-shrink-0" />
                <span className="flex-1 truncate">{holiday.name}</span>
                <span className="text-xs text-purple-600">
                  {new Date(holiday.date).toLocaleDateString(intlLocale(), {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming leaves */}
      {upcomingLeaves.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Your Leaves</p>
          <div className="space-y-1.5">
            {upcomingLeaves.map((leave) => (
              <div
                key={leave.id}
                className="flex items-center gap-2 text-sm"
              >
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: leave.leave_type_color }}
                />
                <span className="flex-1 truncate">{leave.leave_type_name}</span>
                <div className="flex items-center gap-1">
                  {leave.status === 'pending' && (
                    <Clock className="w-3 h-3 text-yellow-500" />
                  )}
                  {leave.status === 'approved' && (
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                  )}
                  <span className="text-xs text-muted-foreground">
                    {new Date(leave.start_date).toLocaleDateString(intlLocale(), {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {upcomingLeaves.length === 0 && upcomingHolidays.length === 0 && (
        <div className="text-center py-4 text-muted-foreground text-sm">
          No upcoming leaves or holidays
        </div>
      )}
    </div>
  )
}
