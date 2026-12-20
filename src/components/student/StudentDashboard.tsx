/**
 * Student Self-Service Dashboard
 *
 * A comprehensive dashboard for students to:
 * - View attendance overview
 * - Check homework/assignments
 * - Access certificates
 * - View exam schedule
 * - Quick access to timetable
 * - Track academic progress
 *
 * Designed for mobile-first with simple, clear UI for students
 */

import { intlLocale } from '@/lib/locale'
import { useState, useMemo } from 'react'
import {
  Calendar,
  BookOpen,
  Award,
  Clock,
  FileText,
  TrendingUp,
  Bell,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  X,
  Download,
  Eye,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'holiday'
export type AssignmentStatus = 'pending' | 'submitted' | 'graded' | 'overdue'
export type ExamType = 'unit_test' | 'mid_term' | 'final' | 'practical' | 'oral'

export interface AttendanceSummary {
  totalDays: number
  presentDays: number
  absentDays: number
  lateDays: number
  percentage: number
  lastUpdated: string
}

export interface Assignment {
  id: string
  subject: string
  title: string
  dueDate: string
  status: AssignmentStatus
  grade?: string
  maxMarks?: number
  obtainedMarks?: number
}

export interface Certificate {
  id: string
  type: string
  title: string
  issuedDate: string
  downloadUrl?: string
}

export interface Exam {
  id: string
  subject: string
  type: ExamType
  date: string
  time: string
  duration: string
  venue?: string
  syllabus?: string[]
}

export interface TimetableSlot {
  id: string
  subject: string
  teacher: string
  startTime: string
  endTime: string
  room?: string
}

export interface Notification {
  id: string
  title: string
  message: string
  timestamp: string
  read: boolean
  type: 'info' | 'warning' | 'success'
}

export interface StudentInfo {
  id: string
  name: string
  rollNumber: string
  class: string
  section: string
  photo?: string | null
}

export interface StudentDashboardProps {
  student: StudentInfo
  attendance: AttendanceSummary
  assignments: Assignment[]
  certificates: Certificate[]
  upcomingExams: Exam[]
  todayTimetable: TimetableSlot[]
  notifications: Notification[]
  onViewAttendance?: () => void
  onViewAssignment?: (assignment: Assignment) => void
  onSubmitAssignment?: (assignmentId: string) => void
  onDownloadCertificate?: (certificate: Certificate) => void
  onViewExam?: (exam: Exam) => void
  onViewTimetable?: () => void
  onMarkNotificationRead?: (notificationId: string) => void
  className?: string
}

// Helper functions
function getExamTypeLabel(type: ExamType): string {
  const labels: Record<ExamType, string> = {
    unit_test: 'Unit Test',
    mid_term: 'Mid Term',
    final: 'Final Exam',
    practical: 'Practical',
    oral: 'Oral/Viva',
  }
  return labels[type]
}

function getStatusColor(status: AssignmentStatus): string {
  const colors: Record<AssignmentStatus, string> = {
    pending: 'text-yellow-600 bg-yellow-50',
    submitted: 'text-blue-600 bg-blue-50',
    graded: 'text-green-600 bg-green-50',
    overdue: 'text-red-600 bg-red-50',
  }
  return colors[status]
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
  })
}

function formatTime(timeString: string): string {
  const [hours, minutes] = timeString.split(':')
  const hour = parseInt(hours, 10)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${minutes} ${ampm}`
}

function getDaysUntil(dateString: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateString)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * Attendance Overview Card
 */
function AttendanceCard({
  attendance,
  onViewDetails,
}: {
  attendance: AttendanceSummary
  onViewDetails?: () => void
}) {
  const getPercentageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600'
    if (percentage >= 75) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <Calendar className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Attendance</h3>
        </div>
        {onViewDetails && (
          <button
            onClick={onViewDetails}
            className="text-purple-600 text-sm font-medium flex items-center gap-1"
          >
            View All
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-center">
          <p className={cn('text-3xl font-bold', getPercentageColor(attendance.percentage))}>
            {attendance.percentage.toFixed(1)}%
          </p>
          <p className="text-xs text-gray-500 mt-1">Overall</p>
        </div>

        <div className="flex gap-4">
          <div className="text-center">
            <p className="text-lg font-semibold text-green-600">{attendance.presentDays}</p>
            <p className="text-xs text-gray-500">Present</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-red-600">{attendance.absentDays}</p>
            <p className="text-xs text-gray-500">Absent</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-yellow-600">{attendance.lateDays}</p>
            <p className="text-xs text-gray-500">Late</p>
          </div>
        </div>
      </div>

      {attendance.percentage < 75 && (
        <div className="mt-3 p-2 bg-red-50 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <p className="text-xs text-red-700">
            Attendance below 75%. Please improve attendance to appear in exams.
          </p>
        </div>
      )}
    </div>
  )
}

/**
 * Assignments Card
 */
function AssignmentsCard({
  assignments,
  onViewAssignment,
  onSubmitAssignment,
}: {
  assignments: Assignment[]
  onViewAssignment?: (assignment: Assignment) => void
  onSubmitAssignment?: (assignmentId: string) => void
}) {
  const pendingCount = assignments.filter(
    (a) => a.status === 'pending' || a.status === 'overdue'
  ).length

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Assignments</h3>
            {pendingCount > 0 && (
              <p className="text-xs text-orange-600">{pendingCount} pending</p>
            )}
          </div>
        </div>
      </div>

      {assignments.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">No assignments</p>
      ) : (
        <div className="space-y-3">
          {assignments.slice(0, 3).map((assignment) => {
            const daysUntil = getDaysUntil(assignment.dueDate)
            const isUrgent = daysUntil <= 2 && assignment.status === 'pending'

            return (
              <div
                key={assignment.id}
                className={cn(
                  'p-3 rounded-lg border',
                  isUrgent ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-gray-50'
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">{assignment.subject}</p>
                    <p className="font-medium text-gray-900 truncate">{assignment.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn('text-xs px-2 py-0.5 rounded-full', getStatusColor(assignment.status))}>
                        {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                      </span>
                      <span className="text-xs text-gray-500">
                        Due: {formatDate(assignment.dueDate)}
                      </span>
                    </div>
                    {assignment.status === 'graded' && assignment.obtainedMarks !== undefined && (
                      <p className="text-sm text-green-600 mt-1">
                        Score: {assignment.obtainedMarks}/{assignment.maxMarks}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    {assignment.status === 'pending' && onSubmitAssignment && (
                      <button
                        onClick={() => onSubmitAssignment(assignment.id)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                    )}
                    {onViewAssignment && (
                      <button
                        onClick={() => onViewAssignment(assignment)}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Today's Timetable Card
 */
function TimetableCard({
  slots,
  onViewFull,
}: {
  slots: TimetableSlot[]
  onViewFull?: () => void
}) {
  const now = new Date()
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`

  const getCurrentSlotIndex = () => {
    return slots.findIndex(
      (slot) => currentTime >= slot.startTime && currentTime < slot.endTime
    )
  }

  const currentSlotIndex = getCurrentSlotIndex()

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <Clock className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Today&apos;s Classes</h3>
        </div>
        {onViewFull && (
          <button
            onClick={onViewFull}
            className="text-green-600 text-sm font-medium flex items-center gap-1"
          >
            Full Timetable
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {slots.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">No classes today</p>
      ) : (
        <div className="space-y-2">
          {slots.map((slot, index) => {
            const isCurrent = index === currentSlotIndex
            const isPast = currentTime > slot.endTime

            return (
              <div
                key={slot.id}
                className={cn(
                  'flex items-center gap-3 p-2 rounded-lg',
                  isCurrent && 'bg-green-50 border border-green-200',
                  isPast && 'opacity-50'
                )}
              >
                <div className="text-xs text-gray-500 w-20">
                  {formatTime(slot.startTime)}
                </div>
                <div className="flex-1">
                  <p className={cn('font-medium', isCurrent ? 'text-green-700' : 'text-gray-900')}>
                    {slot.subject}
                  </p>
                  <p className="text-xs text-gray-500">{slot.teacher}</p>
                </div>
                {slot.room && (
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {slot.room}
                  </span>
                )}
                {isCurrent && (
                  <span className="text-xs bg-green-600 text-white px-2 py-1 rounded">
                    Now
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Upcoming Exams Card
 */
function ExamsCard({
  exams,
  onViewExam,
}: {
  exams: Exam[]
  onViewExam?: (exam: Exam) => void
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
          <FileText className="w-5 h-5 text-orange-600" />
        </div>
        <h3 className="font-semibold text-gray-900">Upcoming Exams</h3>
      </div>

      {exams.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">No upcoming exams</p>
      ) : (
        <div className="space-y-3">
          {exams.slice(0, 3).map((exam) => {
            const daysUntil = getDaysUntil(exam.date)

            return (
              <button
                key={exam.id}
                onClick={() => onViewExam?.(exam)}
                className="w-full p-3 rounded-lg border border-gray-100 bg-gray-50 text-left hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{exam.subject}</p>
                    <p className="text-xs text-gray-500">{getExamTypeLabel(exam.type)}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-600">
                        {formatDate(exam.date)} at {formatTime(exam.time)}
                      </span>
                    </div>
                  </div>
                  <div className={cn(
                    'text-sm font-medium px-2 py-1 rounded',
                    daysUntil <= 3 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                  )}>
                    {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Certificates Card
 */
function CertificatesCard({
  certificates,
  onDownload,
}: {
  certificates: Certificate[]
  onDownload?: (certificate: Certificate) => void
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
          <Award className="w-5 h-5 text-yellow-600" />
        </div>
        <h3 className="font-semibold text-gray-900">My Certificates</h3>
      </div>

      {certificates.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">No certificates yet</p>
      ) : (
        <div className="space-y-2">
          {certificates.slice(0, 3).map((cert) => (
            <div
              key={cert.id}
              className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
            >
              <div>
                <p className="font-medium text-gray-900">{cert.title}</p>
                <p className="text-xs text-gray-500">
                  {cert.type} • {formatDate(cert.issuedDate)}
                </p>
              </div>
              {cert.downloadUrl && onDownload && (
                <button
                  onClick={() => onDownload(cert)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <Download className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Notifications Panel
 */
function NotificationsPanel({
  notifications,
  onClose,
  onMarkRead,
}: {
  notifications: Notification[]
  onClose: () => void
  onMarkRead?: (id: string) => void
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center sm:items-center">
      <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Notifications</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No notifications</p>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={cn(
                  'p-3 rounded-lg border',
                  notification.read ? 'bg-gray-50 border-gray-100' : 'bg-blue-50 border-blue-100'
                )}
                onClick={() => !notification.read && onMarkRead?.(notification.id)}
              >
                <div className="flex items-start gap-2">
                  <div className={cn(
                    'w-2 h-2 rounded-full mt-1.5 flex-shrink-0',
                    notification.type === 'warning' && 'bg-yellow-500',
                    notification.type === 'success' && 'bg-green-500',
                    notification.type === 'info' && 'bg-blue-500'
                  )} />
                  <div>
                    <p className="font-medium text-gray-900">{notification.title}</p>
                    <p className="text-sm text-gray-600">{notification.message}</p>
                    <p className="text-xs text-gray-400 mt-1">{notification.timestamp}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Main Student Dashboard Component
 */
export function StudentDashboard({
  student,
  attendance,
  assignments,
  certificates,
  upcomingExams,
  todayTimetable,
  notifications,
  onViewAttendance,
  onViewAssignment,
  onSubmitAssignment,
  onDownloadCertificate,
  onViewExam,
  onViewTimetable,
  onMarkNotificationRead,
  className,
}: StudentDashboardProps) {
  const [showNotifications, setShowNotifications] = useState(false)

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  return (
    <div className={cn('min-h-screen bg-gray-50', className)}>
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 pb-16">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {student.photo ? (
              <img
                src={student.photo}
                alt={student.name}
                className="w-12 h-12 rounded-full border-2 border-white/30"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <span className="text-lg font-bold">
                  {student.name.charAt(0)}
                </span>
              </div>
            )}
            <div>
              <h1 className="font-semibold">Hello, {student.name.split(' ')[0]}!</h1>
              <p className="text-sm text-white/80">
                {student.class}-{student.section} • Roll #{student.rollNumber}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowNotifications(true)}
            className="relative p-2 hover:bg-white/10 rounded-full"
          >
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content - Overlapping cards */}
      <div className="px-4 -mt-12 pb-8 space-y-4">
        {/* Attendance Overview */}
        <AttendanceCard
          attendance={attendance}
          onViewDetails={onViewAttendance}
        />

        {/* Today's Classes */}
        <TimetableCard
          slots={todayTimetable}
          onViewFull={onViewTimetable}
        />

        {/* Assignments */}
        <AssignmentsCard
          assignments={assignments}
          onViewAssignment={onViewAssignment}
          onSubmitAssignment={onSubmitAssignment}
        />

        {/* Upcoming Exams */}
        <ExamsCard
          exams={upcomingExams}
          onViewExam={onViewExam}
        />

        {/* Certificates */}
        <CertificatesCard
          certificates={certificates}
          onDownload={onDownloadCertificate}
        />

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-200">
            <TrendingUp className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {assignments.filter((a) => a.status === 'graded').length}
            </p>
            <p className="text-xs text-gray-500">Completed</p>
          </div>
          <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-200">
            <Award className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">{certificates.length}</p>
            <p className="text-xs text-gray-500">Certificates</p>
          </div>
          <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-200">
            <FileText className="w-6 h-6 text-orange-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">{upcomingExams.length}</p>
            <p className="text-xs text-gray-500">Exams</p>
          </div>
        </div>
      </div>

      {/* Notifications Panel */}
      {showNotifications && (
        <NotificationsPanel
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkRead={onMarkNotificationRead}
        />
      )}
    </div>
  )
}

/**
 * Compact Dashboard Card for embedding in other views
 */
export interface StudentDashboardCompactProps {
  student: StudentInfo
  attendance: AttendanceSummary
  pendingAssignments: number
  upcomingExamsCount: number
  onViewFull?: () => void
  className?: string
}

export function StudentDashboardCompact({
  student,
  attendance,
  pendingAssignments,
  upcomingExamsCount,
  onViewFull,
  className,
}: StudentDashboardCompactProps) {
  return (
    <div
      className={cn(
        'bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl p-4 text-white',
        className
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {student.photo ? (
            <img
              src={student.photo}
              alt={student.name}
              className="w-10 h-10 rounded-full border-2 border-white/30"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <span className="font-bold">{student.name.charAt(0)}</span>
            </div>
          )}
          <div>
            <p className="font-semibold">{student.name}</p>
            <p className="text-xs text-white/70">
              {student.class}-{student.section}
            </p>
          </div>
        </div>
        {onViewFull && (
          <button
            onClick={onViewFull}
            className="text-sm bg-white/20 px-3 py-1 rounded-full hover:bg-white/30"
          >
            View All
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white/10 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold">{attendance.percentage.toFixed(0)}%</p>
          <p className="text-xs text-white/70">Attendance</p>
        </div>
        <div className="bg-white/10 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold">{pendingAssignments}</p>
          <p className="text-xs text-white/70">Pending</p>
        </div>
        <div className="bg-white/10 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold">{upcomingExamsCount}</p>
          <p className="text-xs text-white/70">Exams</p>
        </div>
      </div>
    </div>
  )
}

export default StudentDashboard
