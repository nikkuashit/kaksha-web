/**
 * Parent Dashboard Page
 * Main dashboard for parents to view children's information
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { useAuth } from '../../contexts/AuthContext'
import {
  Users,
  ClipboardCheck,
  FileSpreadsheet,
  CreditCard,
  Calendar,
  Bell,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

export const Route = createFileRoute('/parent/')({
  component: ParentDashboard,
})

function ParentDashboard() {
  const { user } = useAuth()
  const [selectedChild, setSelectedChild] = useState(0)

  // Mock data for children
  const children = [
    {
      id: 1,
      name: 'Aarav Sharma',
      class: 'Class 10-A',
      rollNo: '001',
      image: null,
      attendance: { present: 92, total: 100 },
      grades: { average: 85, trend: 'up' },
      pendingFees: 15000,
    },
    {
      id: 2,
      name: 'Ananya Sharma',
      class: 'Class 7-B',
      rollNo: '015',
      image: null,
      attendance: { present: 88, total: 100 },
      grades: { average: 91, trend: 'up' },
      pendingFees: 0,
    },
  ]

  const currentChild = children[selectedChild]

  const recentActivity = [
    { type: 'attendance', message: 'Marked present in Class 10-A', time: 'Today, 08:30 AM', child: 'Aarav' },
    { type: 'grade', message: 'Unit Test 1 (Mathematics): 22/25', time: 'Yesterday', child: 'Aarav' },
    { type: 'event', message: 'Parent-Teacher Meeting on March 25', time: '2 days ago', child: 'All' },
    { type: 'fee', message: 'Term 2 fee payment due', time: '3 days ago', child: 'Aarav' },
  ]

  const upcomingEvents = [
    { title: 'Parent-Teacher Meeting', date: 'March 25, 2024', type: 'meeting' },
    { title: 'Annual Sports Day', date: 'April 5, 2024', type: 'event' },
    { title: 'Summer Vacation Begins', date: 'May 15, 2024', type: 'holiday' },
  ]

  const announcements = [
    { title: 'School Timing Change', message: 'New school timing from April: 8:00 AM - 2:30 PM', urgent: true },
    { title: 'Uniform Guidelines', message: 'Students must wear complete uniform daily', urgent: false },
  ]

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">
            Welcome back, {user?.first_name || 'Parent'}!
          </h1>
          <p className="text-blue-100">
            Stay updated with your children's academic progress
          </p>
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
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors ${
                    selectedChild === index
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-border hover:border-blue-300'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    selectedChild === index ? 'bg-blue-600' : 'bg-muted'
                  }`}>
                    <span className={`text-sm font-medium ${
                      selectedChild === index ? 'text-white' : 'text-muted-foreground'
                    }`}>
                      {child.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-foreground">{child.name}</p>
                    <p className="text-xs text-muted-foreground">{child.class}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Child Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Attendance */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              </div>
              {currentChild.attendance.present / currentChild.attendance.total >= 0.75 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">
              {Math.round((currentChild.attendance.present / currentChild.attendance.total) * 100)}%
            </p>
            <p className="text-sm text-muted-foreground">Attendance</p>
            <p className="text-xs text-muted-foreground mt-1">
              {currentChild.attendance.present} / {currentChild.attendance.total} days
            </p>
          </div>

          {/* Grades */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              </div>
              {currentChild.grades.trend === 'up' ? (
                <TrendingUp className="w-5 h-5 text-emerald-500" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{currentChild.grades.average}%</p>
            <p className="text-sm text-muted-foreground">Average Grade</p>
            <p className="text-xs text-emerald-600 mt-1">
              {currentChild.grades.trend === 'up' ? 'Improving' : 'Needs attention'}
            </p>
          </div>

          {/* Pending Fees */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <CreditCard className="w-5 h-5 text-amber-600" />
              </div>
              {currentChild.pendingFees > 0 && (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">
              {currentChild.pendingFees > 0 ? `₹${currentChild.pendingFees.toLocaleString()}` : 'Paid'}
            </p>
            <p className="text-sm text-muted-foreground">Pending Fees</p>
            {currentChild.pendingFees > 0 && (
              <a href="/parent/fees" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
                Pay Now
              </a>
            )}
          </div>

          {/* Upcoming Events */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{upcomingEvents.length}</p>
            <p className="text-sm text-muted-foreground">Upcoming Events</p>
            <a href="/parent/events" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              View Calendar
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
              <a href="/parent/children" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                View All
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {recentActivity.map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-4 pb-4 border-b border-border last:border-b-0 last:pb-0"
                  >
                    <div className={`p-2 rounded-lg ${
                      activity.type === 'attendance' ? 'bg-emerald-100' :
                      activity.type === 'grade' ? 'bg-blue-100' :
                      activity.type === 'event' ? 'bg-purple-100' :
                      'bg-amber-100'
                    }`}>
                      {activity.type === 'attendance' && <ClipboardCheck className="w-4 h-4 text-emerald-600" />}
                      {activity.type === 'grade' && <FileSpreadsheet className="w-4 h-4 text-blue-600" />}
                      {activity.type === 'event' && <Calendar className="w-4 h-4 text-purple-600" />}
                      {activity.type === 'fee' && <CreditCard className="w-4 h-4 text-amber-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{activity.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{activity.time}</span>
                        {activity.child !== 'All' && (
                          <span className="text-xs px-2 py-0.5 bg-muted rounded-full">{activity.child}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Announcements & Events */}
          <div className="space-y-6">
            {/* Announcements */}
            <div className="bg-white rounded-lg border border-border">
              <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-semibold text-foreground">Announcements</h2>
              </div>
              <div className="p-5 space-y-4">
                {announcements.map((announcement, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      announcement.urgent ? 'bg-red-50 border border-red-200' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {announcement.urgent && (
                        <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-foreground">{announcement.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{announcement.message}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Upcoming Events */}
            <div className="bg-white rounded-lg border border-border">
              <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                <Calendar className="w-5 h-5 text-purple-500" />
                <h2 className="text-lg font-semibold text-foreground">Upcoming Events</h2>
              </div>
              <div className="p-5 space-y-3">
                {upcomingEvents.map((event, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <div className={`w-2 h-2 rounded-full ${
                      event.type === 'meeting' ? 'bg-blue-500' :
                      event.type === 'event' ? 'bg-purple-500' :
                      'bg-emerald-500'
                    }`} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{event.title}</p>
                      <p className="text-xs text-muted-foreground">{event.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
          </div>
          <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
            <a
              href="/parent/attendance"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <ClipboardCheck className="w-8 h-8 text-emerald-600" />
              <span className="text-sm font-medium text-foreground">View Attendance</span>
            </a>
            <a
              href="/parent/grades"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <FileSpreadsheet className="w-8 h-8 text-blue-600" />
              <span className="text-sm font-medium text-foreground">View Grades</span>
            </a>
            <a
              href="/parent/fees"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <CreditCard className="w-8 h-8 text-amber-600" />
              <span className="text-sm font-medium text-foreground">Pay Fees</span>
            </a>
            <a
              href="/parent/messages"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <Users className="w-8 h-8 text-purple-600" />
              <span className="text-sm font-medium text-foreground">Contact Teacher</span>
            </a>
          </div>
        </div>
      </div>
    </ParentLayout>
  )
}
