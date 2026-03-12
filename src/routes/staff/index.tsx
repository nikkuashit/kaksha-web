/**
 * Staff Dashboard Page
 * Main dashboard for school staff/teachers
 */

import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { useAuth } from '../../contexts/AuthContext'
import {
  GraduationCap,
  ClipboardCheck,
  FileSpreadsheet,
  BookOpen,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/staff/')({
  component: StaffDashboard,
})

function StaffDashboard() {
  const { user } = useAuth()

  // Mock data for dashboard
  const stats = [
    { label: 'My Classes', value: '5', icon: GraduationCap, color: 'bg-emerald-500' },
    { label: 'Total Students', value: '156', icon: Users, color: 'bg-blue-500' },
    { label: 'Pending Attendance', value: '2', icon: ClipboardCheck, color: 'bg-amber-500' },
    { label: 'Assignments Due', value: '3', icon: BookOpen, color: 'bg-purple-500' },
  ]

  const todaySchedule = [
    { time: '08:00 - 08:45', class: 'Class 10-A', subject: 'Mathematics', room: 'Room 201' },
    { time: '09:00 - 09:45', class: 'Class 9-B', subject: 'Mathematics', room: 'Room 105' },
    { time: '10:00 - 10:45', class: 'Class 11-A', subject: 'Mathematics', room: 'Room 301' },
    { time: '11:00 - 11:45', class: 'Class 8-C', subject: 'Mathematics', room: 'Room 102' },
    { time: '12:30 - 13:15', class: 'Class 10-B', subject: 'Mathematics', room: 'Room 202' },
  ]

  const pendingTasks = [
    { task: 'Mark attendance for Class 10-A', type: 'attendance', urgent: true },
    { task: 'Mark attendance for Class 9-B', type: 'attendance', urgent: true },
    { task: 'Grade Unit Test papers - Class 11-A', type: 'grades', urgent: false },
    { task: 'Submit monthly report', type: 'report', urgent: false },
  ]

  const recentActivity = [
    { action: 'Marked attendance for Class 8-C', time: '2 hours ago' },
    { action: 'Uploaded assignment for Class 10-A', time: '4 hours ago' },
    { action: 'Updated grades for Class 9-B', time: '1 day ago' },
  ]

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.first_name || 'Teacher'}!
          </h1>
          <p className="text-emerald-100">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="bg-white rounded-lg border border-border p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Schedule */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-semibold text-foreground">Today's Schedule</h2>
              </div>
              <a href="/staff/timetable" className="text-sm text-emerald-600 hover:underline">
                View Full Timetable
              </a>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {todaySchedule.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-2 text-muted-foreground min-w-[120px]">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm font-medium">{item.time}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{item.class}</p>
                      <p className="text-sm text-muted-foreground">{item.subject}</p>
                    </div>
                    <div className="text-sm text-muted-foreground">{item.room}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pending Tasks */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold text-foreground">Pending Tasks</h2>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {pendingTasks.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <div className={`w-2 h-2 rounded-full mt-1.5 ${item.urgent ? 'bg-red-500' : 'bg-amber-500'}`} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{item.task}</p>
                      <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded ${
                        item.type === 'attendance' ? 'bg-blue-100 text-blue-700' :
                        item.type === 'grades' ? 'bg-purple-100 text-purple-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {item.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <a
                href="/staff/attendance"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <ClipboardCheck className="w-8 h-8 text-emerald-600" />
                <span className="text-sm font-medium text-foreground">Mark Attendance</span>
              </a>
              <a
                href="/staff/grades"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <FileSpreadsheet className="w-8 h-8 text-blue-600" />
                <span className="text-sm font-medium text-foreground">Enter Grades</span>
              </a>
              <a
                href="/staff/assignments"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <BookOpen className="w-8 h-8 text-purple-600" />
                <span className="text-sm font-medium text-foreground">Assignments</span>
              </a>
              <a
                href="/staff/classes"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <GraduationCap className="w-8 h-8 text-amber-600" />
                <span className="text-sm font-medium text-foreground">My Classes</span>
              </a>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {recentActivity.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 pb-4 border-b border-border last:border-b-0 last:pb-0"
                  >
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{item.action}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StaffLayout>
  )
}
