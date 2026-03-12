/**
 * Student Dashboard Page
 * Main dashboard for students to view their academic information
 */

import { createFileRoute } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { useAuth } from '../../contexts/AuthContext'
import {
  ClipboardCheck,
  FileSpreadsheet,
  Calendar,
  Bell,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  Award,
} from 'lucide-react'

export const Route = createFileRoute('/student/')({
  component: StudentDashboard,
})

function StudentDashboard() {
  const { user } = useAuth()

  // Mock data for student
  const studentInfo = {
    class: 'Class 10-A',
    rollNo: '001',
    admissionNo: 'SVP2024001',
    attendance: { present: 92, total: 100 },
    grades: { average: 85, trend: 'up' as const },
    pendingAssignments: 3,
    upcomingExams: 2,
  }

  const todaySchedule = [
    { time: '08:00 - 08:45', subject: 'Mathematics', teacher: 'Mrs. Sharma', room: 'Room 101' },
    { time: '08:45 - 09:30', subject: 'English', teacher: 'Mr. Verma', room: 'Room 101' },
    { time: '09:45 - 10:30', subject: 'Science', teacher: 'Dr. Patel', room: 'Lab 1' },
    { time: '10:30 - 11:15', subject: 'Hindi', teacher: 'Mrs. Gupta', room: 'Room 101' },
    { time: '11:30 - 12:15', subject: 'Social Studies', teacher: 'Mr. Singh', room: 'Room 102' },
    { time: '12:15 - 01:00', subject: 'Computer Science', teacher: 'Ms. Rao', room: 'Lab 2' },
  ]

  const recentGrades = [
    { subject: 'Mathematics', assessment: 'Unit Test 1', score: '22/25', grade: 'A', date: 'March 10' },
    { subject: 'Science', assessment: 'Lab Report', score: '18/20', grade: 'A', date: 'March 8' },
    { subject: 'English', assessment: 'Essay Writing', score: '15/20', grade: 'B+', date: 'March 5' },
  ]

  const pendingAssignments = [
    { subject: 'Mathematics', title: 'Chapter 5 Problems', dueDate: 'March 15', priority: 'high' },
    { subject: 'Science', title: 'Lab Report - Photosynthesis', dueDate: 'March 16', priority: 'medium' },
    { subject: 'English', title: 'Book Review', dueDate: 'March 20', priority: 'low' },
  ]

  const announcements = [
    { title: 'Exam Schedule Released', message: 'Term 2 examination schedule is now available', urgent: true },
    { title: 'Sports Day Registration', message: 'Register for Sports Day events before March 20', urgent: false },
  ]

  const achievements = [
    { title: '100% Attendance', icon: '🏆', date: 'February 2024' },
    { title: 'Math Olympiad - 2nd Place', icon: '🥈', date: 'January 2024' },
  ]

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">
            Welcome back, {user?.first_name || 'Student'}!
          </h1>
          <p className="text-emerald-100">
            {studentInfo.class} | Roll No: {studentInfo.rollNo}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Attendance */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              </div>
              {studentInfo.attendance.present / studentInfo.attendance.total >= 0.75 ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">
              {Math.round((studentInfo.attendance.present / studentInfo.attendance.total) * 100)}%
            </p>
            <p className="text-sm text-muted-foreground">Attendance</p>
            <p className="text-xs text-muted-foreground mt-1">
              {studentInfo.attendance.present} / {studentInfo.attendance.total} days
            </p>
          </div>

          {/* Average Grade */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              </div>
              {studentInfo.grades.trend === 'up' ? (
                <TrendingUp className="w-5 h-5 text-emerald-500" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{studentInfo.grades.average}%</p>
            <p className="text-sm text-muted-foreground">Average Grade</p>
            <p className="text-xs text-emerald-600 mt-1">
              {studentInfo.grades.trend === 'up' ? 'Improving' : 'Needs attention'}
            </p>
          </div>

          {/* Pending Assignments */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-amber-600" />
              </div>
              {studentInfo.pendingAssignments > 0 && (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{studentInfo.pendingAssignments}</p>
            <p className="text-sm text-muted-foreground">Pending Assignments</p>
            <a href="/student/assignments" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              View All
            </a>
          </div>

          {/* Upcoming Exams */}
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{studentInfo.upcomingExams}</p>
            <p className="text-sm text-muted-foreground">Upcoming Exams</p>
            <a href="/student/timetable" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              View Schedule
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Schedule */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-semibold text-foreground">Today's Schedule</h2>
              </div>
              <a href="/student/timetable" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                Full Timetable
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {todaySchedule.map((period, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="w-24 text-xs font-medium text-muted-foreground">
                      {period.time}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{period.subject}</p>
                      <p className="text-xs text-muted-foreground">{period.teacher} - {period.room}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar - Announcements & Achievements */}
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

            {/* Recent Achievements */}
            <div className="bg-white rounded-lg border border-border">
              <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-semibold text-foreground">Achievements</h2>
              </div>
              <div className="p-5 space-y-3">
                {achievements.map((achievement, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-amber-50 to-yellow-50"
                  >
                    <span className="text-2xl">{achievement.icon}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{achievement.title}</p>
                      <p className="text-xs text-muted-foreground">{achievement.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Grades & Assignments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Grades */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Recent Grades</h2>
              <a href="/student/grades" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                View All
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {recentGrades.map((grade, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-foreground">{grade.subject}</p>
                      <p className="text-xs text-muted-foreground">{grade.assessment}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">{grade.score}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        grade.grade.startsWith('A') ? 'bg-emerald-100 text-emerald-700' :
                        grade.grade.startsWith('B') ? 'bg-blue-100 text-blue-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        Grade {grade.grade}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pending Assignments */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Pending Assignments</h2>
              <a href="/student/assignments" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                View All
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
            <div className="p-5">
              <div className="space-y-3">
                {pendingAssignments.map((assignment, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        assignment.priority === 'high' ? 'bg-red-500' :
                        assignment.priority === 'medium' ? 'bg-amber-500' :
                        'bg-emerald-500'
                      }`} />
                      <div>
                        <p className="font-medium text-foreground">{assignment.title}</p>
                        <p className="text-xs text-muted-foreground">{assignment.subject}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Due</p>
                      <p className="text-sm font-medium text-foreground">{assignment.dueDate}</p>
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
