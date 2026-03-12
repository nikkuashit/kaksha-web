/**
 * Student Timetable Page
 * View class schedule and weekly timetable
 */

import { createFileRoute } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  Calendar,
  Clock,
  MapPin,
  User,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useState } from 'react'

export const Route = createFileRoute('/student/timetable')({
  component: StudentTimetable,
})

function StudentTimetable() {
  const [currentWeek, setCurrentWeek] = useState(0) // 0 = current week

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const timeSlots = [
    '08:00 - 08:45',
    '08:45 - 09:30',
    '09:30 - 09:45', // Break
    '09:45 - 10:30',
    '10:30 - 11:15',
    '11:15 - 12:00',
    '12:00 - 12:45', // Lunch
    '12:45 - 01:30',
    '01:30 - 02:15',
  ]

  // Mock timetable data
  const timetable: Record<string, Record<string, { subject: string; teacher: string; room: string; type?: string } | null>> = {
    Monday: {
      '08:00 - 08:45': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '08:45 - 09:30': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '10:30 - 11:15': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '11:15 - 12:00': { subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
      '12:00 - 12:45': { subject: 'Lunch Break', teacher: '', room: '', type: 'lunch' },
      '12:45 - 01:30': { subject: 'Computer Science', teacher: 'Ms. Rao', room: 'Lab 2' },
      '01:30 - 02:15': { subject: 'Physical Education', teacher: 'Mr. Kumar', room: 'Playground', type: 'activity' },
    },
    Tuesday: {
      '08:00 - 08:45': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '08:45 - 09:30': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '10:30 - 11:15': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '11:15 - 12:00': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '12:00 - 12:45': { subject: 'Lunch Break', teacher: '', room: '', type: 'lunch' },
      '12:45 - 01:30': { subject: 'Art', teacher: 'Mrs. Mehra', room: 'Art Room', type: 'activity' },
      '01:30 - 02:15': { subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
    },
    Wednesday: {
      '08:00 - 08:45': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '08:45 - 09:30': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '10:30 - 11:15': { subject: 'Computer Science', teacher: 'Ms. Rao', room: 'Lab 2' },
      '11:15 - 12:00': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '12:00 - 12:45': { subject: 'Lunch Break', teacher: '', room: '', type: 'lunch' },
      '12:45 - 01:30': { subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
      '01:30 - 02:15': { subject: 'Music', teacher: 'Mr. Das', room: 'Music Room', type: 'activity' },
    },
    Thursday: {
      '08:00 - 08:45': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '08:45 - 09:30': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '10:30 - 11:15': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '11:15 - 12:00': { subject: 'Computer Science', teacher: 'Ms. Rao', room: 'Lab 2' },
      '12:00 - 12:45': { subject: 'Lunch Break', teacher: '', room: '', type: 'lunch' },
      '12:45 - 01:30': { subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
      '01:30 - 02:15': { subject: 'Library', teacher: 'Mrs. Joshi', room: 'Library', type: 'activity' },
    },
    Friday: {
      '08:00 - 08:45': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '08:45 - 09:30': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '10:30 - 11:15': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '11:15 - 12:00': { subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
      '12:00 - 12:45': { subject: 'Lunch Break', teacher: '', room: '', type: 'lunch' },
      '12:45 - 01:30': { subject: 'Physical Education', teacher: 'Mr. Kumar', room: 'Playground', type: 'activity' },
      '01:30 - 02:15': { subject: 'Computer Science', teacher: 'Ms. Rao', room: 'Lab 2' },
    },
    Saturday: {
      '08:00 - 08:45': { subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
      '08:45 - 09:30': { subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
      '09:30 - 09:45': { subject: 'Break', teacher: '', room: '', type: 'break' },
      '09:45 - 10:30': { subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
      '10:30 - 11:15': { subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
      '11:15 - 12:00': { subject: 'Extra Class', teacher: 'Various', room: 'Room 101', type: 'activity' },
      '12:00 - 12:45': null,
      '12:45 - 01:30': null,
      '01:30 - 02:15': null,
    },
  }

  // Today's classes
  const today = new Date()
  const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()]
  const todaySchedule = dayName !== 'Sunday' ? timetable[dayName] : null

  const getSubjectColor = (subject: string, type?: string) => {
    if (type === 'break' || type === 'lunch') return 'bg-gray-100 text-gray-600'
    if (type === 'activity') return 'bg-purple-100 text-purple-700'

    const colors: Record<string, string> = {
      'Mathematics': 'bg-blue-100 text-blue-700',
      'Science': 'bg-green-100 text-green-700',
      'English': 'bg-amber-100 text-amber-700',
      'Hindi': 'bg-rose-100 text-rose-700',
      'Social Studies': 'bg-indigo-100 text-indigo-700',
      'Computer Science': 'bg-cyan-100 text-cyan-700',
    }
    return colors[subject] || 'bg-emerald-100 text-emerald-700'
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Class Timetable</h1>
            <p className="text-muted-foreground mt-1">View your weekly class schedule</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentWeek(currentWeek - 1)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-medium text-foreground min-w-32 text-center">
              {currentWeek === 0 ? 'This Week' : currentWeek === -1 ? 'Last Week' : currentWeek === 1 ? 'Next Week' : `Week ${currentWeek > 0 ? '+' : ''}${currentWeek}`}
            </span>
            <button
              onClick={() => setCurrentWeek(currentWeek + 1)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Today's Schedule Quick View */}
        {todaySchedule && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5" />
              <h2 className="text-lg font-semibold">Today's Schedule - {dayName}</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {Object.entries(todaySchedule)
                .filter(([_, cls]) => cls && cls.type !== 'break' && cls.type !== 'lunch')
                .slice(0, 5)
                .map(([time, cls], index) => (
                  <div key={index} className="bg-white/20 rounded-lg p-3">
                    <p className="text-emerald-100 text-xs">{time}</p>
                    <p className="font-medium">{cls?.subject}</p>
                    <p className="text-emerald-100 text-xs">{cls?.room}</p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Weekly Timetable */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Weekly Timetable</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground w-32">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Time
                    </div>
                  </th>
                  {days.map((day) => (
                    <th
                      key={day}
                      className={`px-4 py-3 text-left text-sm font-medium ${
                        day === dayName ? 'bg-emerald-100 text-emerald-700' : 'text-muted-foreground'
                      }`}
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map((time, timeIndex) => (
                  <tr key={time} className="border-t border-border">
                    <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {time}
                    </td>
                    {days.map((day) => {
                      const cls = timetable[day]?.[time]
                      if (!cls) {
                        return (
                          <td key={day} className="px-4 py-3">
                            <div className="text-center text-muted-foreground text-sm">-</div>
                          </td>
                        )
                      }
                      return (
                        <td
                          key={day}
                          className={`px-4 py-3 ${day === dayName ? 'bg-emerald-50' : ''}`}
                        >
                          <div className={`rounded-lg p-2 ${getSubjectColor(cls.subject, cls.type)}`}>
                            <p className="font-medium text-sm">{cls.subject}</p>
                            {cls.teacher && (
                              <div className="flex items-center gap-1 mt-1">
                                <User className="w-3 h-3" />
                                <span className="text-xs">{cls.teacher}</span>
                              </div>
                            )}
                            {cls.room && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3" />
                                <span className="text-xs">{cls.room}</span>
                              </div>
                            )}
                          </div>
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
        <div className="bg-white rounded-lg border border-border p-5">
          <h3 className="text-sm font-medium text-foreground mb-3">Subject Legend</h3>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-100" />
              <span className="text-sm text-muted-foreground">Mathematics</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-100" />
              <span className="text-sm text-muted-foreground">Science</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-amber-100" />
              <span className="text-sm text-muted-foreground">English</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-rose-100" />
              <span className="text-sm text-muted-foreground">Hindi</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-indigo-100" />
              <span className="text-sm text-muted-foreground">Social Studies</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-cyan-100" />
              <span className="text-sm text-muted-foreground">Computer Science</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-purple-100" />
              <span className="text-sm text-muted-foreground">Activity/Special</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-100" />
              <span className="text-sm text-muted-foreground">Break/Lunch</span>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
