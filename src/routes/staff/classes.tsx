/**
 * Staff Classes Page
 * View assigned classes and students
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  GraduationCap,
  Users,
  Clock,
  Search,
  ChevronRight,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
} from 'lucide-react'

export const Route = createFileRoute('/staff/classes')({
  component: StaffClasses,
})

function StaffClasses() {
  const [search, setSearch] = useState('')

  // Mock data for classes
  const classes = [
    {
      id: 1,
      name: 'Class 10-A',
      subject: 'Mathematics',
      students: 35,
      schedule: 'Mon, Wed, Fri - 08:00 AM',
      room: 'Room 201',
      pendingAttendance: true,
      nextClass: 'Today, 08:00 AM',
    },
    {
      id: 2,
      name: 'Class 9-B',
      subject: 'Mathematics',
      students: 32,
      schedule: 'Mon, Wed, Fri - 09:00 AM',
      room: 'Room 105',
      pendingAttendance: false,
      nextClass: 'Today, 09:00 AM',
    },
    {
      id: 3,
      name: 'Class 11-A',
      subject: 'Mathematics',
      students: 28,
      schedule: 'Tue, Thu - 10:00 AM',
      room: 'Room 301',
      pendingAttendance: false,
      nextClass: 'Tomorrow, 10:00 AM',
    },
    {
      id: 4,
      name: 'Class 8-C',
      subject: 'Mathematics',
      students: 38,
      schedule: 'Mon, Wed - 11:00 AM',
      room: 'Room 102',
      pendingAttendance: true,
      nextClass: 'Today, 11:00 AM',
    },
    {
      id: 5,
      name: 'Class 10-B',
      subject: 'Mathematics',
      students: 34,
      schedule: 'Tue, Thu - 12:30 PM',
      room: 'Room 202',
      pendingAttendance: false,
      nextClass: 'Tomorrow, 12:30 PM',
    },
  ]

  const filteredClasses = classes.filter(
    (cls) =>
      cls.name.toLowerCase().includes(search.toLowerCase()) ||
      cls.subject.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Classes</h1>
            <p className="text-muted-foreground mt-1">
              View and manage your assigned classes
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search classes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 w-64 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{classes.length}</p>
                <p className="text-sm text-muted-foreground">Total Classes</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {classes.reduce((sum, cls) => sum + cls.students, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Total Students</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <ClipboardCheck className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {classes.filter((cls) => cls.pendingAttendance).length}
                </p>
                <p className="text-sm text-muted-foreground">Pending Attendance</p>
              </div>
            </div>
          </div>
        </div>

        {/* Classes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClasses.map((cls) => (
            <div
              key={cls.id}
              className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{cls.name}</h3>
                    <p className="text-sm text-muted-foreground">{cls.subject}</p>
                  </div>
                  {cls.pendingAttendance && (
                    <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                      Pending
                    </span>
                  )}
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{cls.students} Students</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>{cls.schedule}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BookOpen className="w-4 h-4" />
                    <span>{cls.room}</span>
                  </div>
                </div>

                <div className="text-sm">
                  <span className="text-muted-foreground">Next class: </span>
                  <span className="font-medium text-emerald-600">{cls.nextClass}</span>
                </div>
              </div>

              <div className="border-t border-border bg-muted/30 p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <a
                    href={`/staff/attendance?class=${cls.id}`}
                    className="p-2 hover:bg-emerald-100 rounded-lg transition-colors text-muted-foreground hover:text-emerald-600"
                    title="Mark Attendance"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                  </a>
                  <a
                    href={`/staff/grades?class=${cls.id}`}
                    className="p-2 hover:bg-blue-100 rounded-lg transition-colors text-muted-foreground hover:text-blue-600"
                    title="View Grades"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </a>
                </div>
                <a
                  href={`/staff/classes/${cls.id}`}
                  className="flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  View Details
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {filteredClasses.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border border-border">
            <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">No classes found</h3>
            <p className="text-sm text-muted-foreground">
              {search ? 'Try adjusting your search' : 'You have no assigned classes'}
            </p>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
