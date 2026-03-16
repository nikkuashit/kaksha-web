/**
 * Staff Timetable Page
 * View weekly class schedule
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  Calendar,
  Clock,
  MapPin,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react'

export const Route = createFileRoute('/staff/timetable')({
  component: StaffTimetable,
})

interface TimetableSlot {
  time: string
  class: string
  subject: string
  room: string
}

function StaffTimetable() {
  const [currentWeek, setCurrentWeek] = useState(0)

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const timeSlots = [
    '08:00 - 08:45',
    '08:45 - 09:30',
    '09:45 - 10:30',
    '10:30 - 11:15',
    '11:30 - 12:15',
    '12:15 - 13:00',
    '14:00 - 14:45',
    '14:45 - 15:30',
  ]

  // Mock timetable data
  const timetable: Record<string, Record<string, TimetableSlot | null>> = {
    Monday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
      '08:45 - 09:30': { time: '08:45 - 09:30', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
      '09:45 - 10:30': null,
      '10:30 - 11:15': { time: '10:30 - 11:15', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
      '11:30 - 12:15': { time: '11:30 - 12:15', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '12:15 - 13:00': null,
      '14:00 - 14:45': { time: '14:00 - 14:45', class: 'Class 10-B', subject: 'Mathematics', room: 'Room 202' },
      '14:45 - 15:30': null,
    },
    Tuesday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '08:45 - 09:30': null,
      '09:45 - 10:30': { time: '09:45 - 10:30', class: 'Class 10-B', subject: 'Mathematics', room: 'Room 202' },
      '10:30 - 11:15': { time: '10:30 - 11:15', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
      '11:30 - 12:15': null,
      '12:15 - 13:00': { time: '12:15 - 13:00', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
      '14:00 - 14:45': null,
      '14:45 - 15:30': { time: '14:45 - 15:30', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
    },
    Wednesday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
      '08:45 - 09:30': { time: '08:45 - 09:30', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
      '09:45 - 10:30': { time: '09:45 - 10:30', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '10:30 - 11:15': null,
      '11:30 - 12:15': { time: '11:30 - 12:15', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
      '12:15 - 13:00': null,
      '14:00 - 14:45': null,
      '14:45 - 15:30': null,
    },
    Thursday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '08:45 - 09:30': { time: '08:45 - 09:30', class: 'Class 10-B', subject: 'Mathematics', room: 'Room 202' },
      '09:45 - 10:30': null,
      '10:30 - 11:15': { time: '10:30 - 11:15', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
      '11:30 - 12:15': { time: '11:30 - 12:15', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
      '12:15 - 13:00': null,
      '14:00 - 14:45': { time: '14:00 - 14:45', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
      '14:45 - 15:30': null,
    },
    Friday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
      '08:45 - 09:30': { time: '08:45 - 09:30', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
      '09:45 - 10:30': null,
      '10:30 - 11:15': null,
      '11:30 - 12:15': { time: '11:30 - 12:15', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '12:15 - 13:00': { time: '12:15 - 13:00', class: 'Class 10-B', subject: 'Mathematics', room: 'Room 202' },
      '14:00 - 14:45': null,
      '14:45 - 15:30': { time: '14:45 - 15:30', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
    },
    Saturday: {
      '08:00 - 08:45': { time: '08:00 - 08:45', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
      '08:45 - 09:30': { time: '08:45 - 09:30', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
      '09:45 - 10:30': null,
      '10:30 - 11:15': null,
      '11:30 - 12:15': null,
      '12:15 - 13:00': null,
      '14:00 - 14:45': null,
      '14:45 - 15:30': null,
    },
  }

  const getWeekDates = (weekOffset: number) => {
    const today = new Date()
    const monday = new Date(today)
    monday.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7)

    return days.map((_, index) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + index)
      return date
    })
  }

  const weekDates = getWeekDates(currentWeek)
  const todayIndex = new Date().getDay() - 1 // 0 = Monday

  const classColors: Record<string, string> = {
    'Class 10-A': 'bg-emerald-100 border-emerald-300 text-emerald-800',
    'Class 9-B': 'bg-blue-100 border-blue-300 text-blue-800',
    'Class 11-A': 'bg-purple-100 border-purple-300 text-purple-800',
    'Class 8-C': 'bg-amber-100 border-amber-300 text-amber-800',
    'Class 10-B': 'bg-rose-100 border-rose-300 text-rose-800',
  }

  const totalClasses = Object.values(timetable).reduce(
    (sum, day) => sum + Object.values(day).filter((slot) => slot !== null).length,
    0
  )

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Timetable</h1>
            <p className="text-muted-foreground mt-1">
              View your weekly class schedule
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentWeek(currentWeek - 1)}
              className="p-2 border border-input rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentWeek(0)}
              className="px-4 py-2 text-sm font-medium text-emerald-600 border border-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              This Week
            </button>
            <button
              onClick={() => setCurrentWeek(currentWeek + 1)}
              className="p-2 border border-input rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center gap-3">
          <Info className="w-5 h-5 text-blue-500 shrink-0" />
          <span className="text-blue-700 text-sm">
            Timetable data shown is placeholder. Timetable management will be available once the backend API is configured.
          </span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <Calendar className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalClasses}</p>
                <p className="text-sm text-muted-foreground">Classes/Week</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">5</p>
                <p className="text-sm text-muted-foreground">Different Classes</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Clock className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalClasses * 45}</p>
                <p className="text-sm text-muted-foreground">Minutes/Week</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <MapPin className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">5</p>
                <p className="text-sm text-muted-foreground">Different Rooms</p>
              </div>
            </div>
          </div>
        </div>

        {/* Timetable Grid */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground w-28">
                    Time
                  </th>
                  {days.map((day, index) => (
                    <th
                      key={day}
                      className={`px-4 py-3 text-center text-sm font-medium ${
                        currentWeek === 0 && index === todayIndex
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'text-muted-foreground'
                      }`}
                    >
                      <div>{day}</div>
                      <div className="text-xs font-normal mt-0.5">
                        {weekDates[index].toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {timeSlots.map((time) => (
                  <tr key={time} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-muted-foreground whitespace-nowrap">
                      {time}
                    </td>
                    {days.map((day, index) => {
                      const slot = timetable[day]?.[time]
                      const isToday = currentWeek === 0 && index === todayIndex

                      return (
                        <td
                          key={`${day}-${time}`}
                          className={`px-2 py-2 ${isToday ? 'bg-emerald-50/50' : ''}`}
                        >
                          {slot ? (
                            <div
                              className={`p-2 rounded-lg border ${classColors[slot.class] || 'bg-gray-100 border-gray-300'}`}
                            >
                              <p className="font-medium text-sm">{slot.class}</p>
                              <p className="text-xs opacity-80">{slot.subject}</p>
                              <p className="text-xs opacity-60 mt-1">{slot.room}</p>
                            </div>
                          ) : (
                            <div className="p-2 text-center text-xs text-muted-foreground">
                              -
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-lg border border-border p-4">
          <h3 className="text-sm font-medium text-foreground mb-3">Classes Legend</h3>
          <div className="flex flex-wrap gap-3">
            {Object.entries(classColors).map(([className, colors]) => (
              <div
                key={className}
                className={`px-3 py-1.5 rounded-lg border text-sm ${colors}`}
              >
                {className}
              </div>
            ))}
          </div>
        </div>
      </div>
    </StaffLayout>
  )
}
