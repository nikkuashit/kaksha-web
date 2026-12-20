/**
 * ParentDashboard - "Peace of Mind" Dashboard for Parents
 *
 * Features:
 * - Today's status at a glance (child present/absent)
 * - Bus location card with ETA
 * - Upcoming events and homework
 * - Quick actions (contact teacher, pay fees)
 * - Recent notifications
 * - Health and emergency info
 */

import { intlLocale } from '@/lib/locale'
import { useState, useMemo } from 'react'
import {
  User,
  Bus,
  Calendar,
  Bell,
  Phone,
  CreditCard,
  BookOpen,
  Heart,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  MapPin,
  Users,
  GraduationCap,
  FileText,
  AlertTriangle,
  Smile,
  Frown,
  Meh,
  RefreshCw,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { BusStatusCard, type BusRoute } from './LiveBusTracker'
import { formatMoney } from '@/lib/format'

// Types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'not_marked'

export interface ChildInfo {
  id: string
  name: string
  photoUrl?: string | null
  grade: string
  section: string
  rollNumber: string
  classTeacher: {
    name: string
    phone?: string
  }
}

export interface TodayStatus {
  attendance: AttendanceStatus
  checkInTime?: string
  busStatus?: 'waiting' | 'boarded' | 'in_transit' | 'reached'
  homeworkPending: number
  feeDue: number
}

export interface UpcomingEvent {
  id: string
  title: string
  date: string
  type: 'exam' | 'holiday' | 'event' | 'ptm'
}

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'success' | 'urgent'
  time: string
  isRead: boolean
}

export interface ParentDashboardProps {
  child: ChildInfo
  todayStatus: TodayStatus
  busRoute?: BusRoute
  upcomingEvents: UpcomingEvent[]
  notifications: Notification[]
  onContactTeacher?: () => void
  onPayFees?: () => void
  onViewHomework?: () => void
  onViewBusTracker?: () => void
  onViewAttendance?: () => void
  onViewNotification?: (notification: Notification) => void
  onRefresh?: () => Promise<void>
  isLoading?: boolean
  className?: string
}

function getAttendanceConfig(status: AttendanceStatus) {
  switch (status) {
    case 'present':
      return {
        icon: CheckCircle2,
        color: 'text-green-600',
        bg: 'bg-green-100',
        label: 'Present',
        emoji: Smile,
      }
    case 'absent':
      return {
        icon: AlertCircle,
        color: 'text-red-600',
        bg: 'bg-red-100',
        label: 'Absent',
        emoji: Frown,
      }
    case 'late':
      return {
        icon: Clock,
        color: 'text-yellow-600',
        bg: 'bg-yellow-100',
        label: 'Late',
        emoji: Meh,
      }
    case 'not_marked':
    default:
      return {
        icon: Clock,
        color: 'text-gray-600',
        bg: 'bg-gray-100',
        label: 'Not Marked',
        emoji: Meh,
      }
  }
}

function getNotificationConfig(type: Notification['type']) {
  switch (type) {
    case 'urgent':
      return { color: 'text-red-600', bg: 'bg-red-100', icon: AlertTriangle }
    case 'warning':
      return { color: 'text-yellow-600', bg: 'bg-yellow-100', icon: AlertCircle }
    case 'success':
      return { color: 'text-green-600', bg: 'bg-green-100', icon: CheckCircle2 }
    case 'info':
    default:
      return { color: 'text-blue-600', bg: 'bg-blue-100', icon: Bell }
  }
}

function formatTime(timeString: string): string {
  const date = new Date(timeString)
  return date.toLocaleTimeString(intlLocale(), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatEventDate(dateString: string): string {
  const date = new Date(dateString)
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  if (date.toDateString() === today.toDateString()) {
    return 'Today'
  }
  if (date.toDateString() === tomorrow.toDateString()) {
    return 'Tomorrow'
  }
  return date.toLocaleDateString(intlLocale(), { month: 'short', day: 'numeric' })
}

export function ParentDashboard({
  child,
  todayStatus,
  busRoute,
  upcomingEvents,
  notifications,
  onContactTeacher,
  onPayFees,
  onViewHomework,
  onViewBusTracker,
  onViewAttendance,
  onViewNotification,
  onRefresh,
  isLoading = false,
  className,
}: ParentDashboardProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)

  const attendanceConfig = getAttendanceConfig(todayStatus.attendance)
  const AttendanceIcon = attendanceConfig.icon
  const EmojiIcon = attendanceConfig.emoji

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead),
    [notifications]
  )

  const handleRefresh = async () => {
    if (!onRefresh) return
    setIsRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header with child info */}
      <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            {child.photoUrl ? (
              <img
                src={child.photoUrl}
                alt={child.name}
                className="w-14 h-14 rounded-full border-2 border-white/30 object-cover"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
                <User className="w-7 h-7" />
              </div>
            )}
            <div>
              <h1 className="text-lg font-semibold">{child.name}</h1>
              <p className="text-sm text-white/80">
                Class {child.grade}-{child.section} | Roll #{child.rollNumber}
              </p>
            </div>
          </div>
          {onRefresh && (
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <RefreshCw className={cn('w-5 h-5', isRefreshing && 'animate-spin')} />
            </button>
          )}
        </div>

        {/* Today's attendance status - prominent */}
        <div
          className={cn(
            'rounded-lg p-3 flex items-center gap-3',
            todayStatus.attendance === 'present' ? 'bg-white/20' : 'bg-white/30'
          )}
          onClick={onViewAttendance}
        >
          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', attendanceConfig.bg)}>
            <EmojiIcon className={cn('w-6 h-6', attendanceConfig.color)} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <AttendanceIcon className="w-4 h-4" />
              <span className="font-medium">Today: {attendanceConfig.label}</span>
            </div>
            {todayStatus.checkInTime && (
              <p className="text-sm text-white/80">
                Checked in at {formatTime(todayStatus.checkInTime)}
              </p>
            )}
          </div>
          {onViewAttendance && <ChevronRight className="w-5 h-5 opacity-60" />}
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {/* Homework Pending */}
        <button
          onClick={onViewHomework}
          className="bg-white rounded-lg border border-border p-3 text-center hover:border-emerald-300 transition-colors"
        >
          <div className="w-8 h-8 mx-auto mb-1 rounded-full bg-purple-100 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-lg font-bold text-foreground">{todayStatus.homeworkPending}</p>
          <p className="text-xs text-muted-foreground">Pending Tasks</p>
        </button>

        {/* Fee Due */}
        <button
          onClick={onPayFees}
          className="bg-white rounded-lg border border-border p-3 text-center hover:border-emerald-300 transition-colors"
        >
          <div className={cn(
            'w-8 h-8 mx-auto mb-1 rounded-full flex items-center justify-center',
            todayStatus.feeDue > 0 ? 'bg-red-100' : 'bg-green-100'
          )}>
            <CreditCard className={cn(
              'w-4 h-4',
              todayStatus.feeDue > 0 ? 'text-red-600' : 'text-green-600'
            )} />
          </div>
          <p className="text-lg font-bold text-foreground">
            {todayStatus.feeDue > 0 ? `${formatMoney(todayStatus.feeDue)}` : 'Clear'}
          </p>
          <p className="text-xs text-muted-foreground">Fee Status</p>
        </button>

        {/* Contact Teacher */}
        <button
          onClick={onContactTeacher}
          className="bg-white rounded-lg border border-border p-3 text-center hover:border-emerald-300 transition-colors"
        >
          <div className="w-8 h-8 mx-auto mb-1 rounded-full bg-blue-100 flex items-center justify-center">
            <Phone className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-sm font-medium text-foreground truncate">{child.classTeacher.name}</p>
          <p className="text-xs text-muted-foreground">Class Teacher</p>
        </button>
      </div>

      {/* Bus Tracker Card */}
      {busRoute && (
        <div onClick={onViewBusTracker} className="cursor-pointer">
          <BusStatusCard
            route={busRoute}
            childName={child.name}
          />
        </div>
      )}

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <h3 className="font-medium text-sm">Upcoming</h3>
            </div>
          </div>
          <div className="space-y-2">
            {upcomingEvents.slice(0, 3).map((event) => (
              <div
                key={event.id}
                className="flex items-center gap-3 p-2 rounded-lg bg-muted/30"
              >
                <div className={cn(
                  'w-8 h-8 rounded-lg flex items-center justify-center',
                  event.type === 'exam' && 'bg-red-100 text-red-600',
                  event.type === 'holiday' && 'bg-green-100 text-green-600',
                  event.type === 'event' && 'bg-blue-100 text-blue-600',
                  event.type === 'ptm' && 'bg-purple-100 text-purple-600'
                )}>
                  {event.type === 'exam' && <FileText className="w-4 h-4" />}
                  {event.type === 'holiday' && <Calendar className="w-4 h-4" />}
                  {event.type === 'event' && <Users className="w-4 h-4" />}
                  {event.type === 'ptm' && <GraduationCap className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{event.title}</p>
                  <p className="text-xs text-muted-foreground">{formatEventDate(event.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notifications */}
      <div className="bg-white rounded-lg border border-border p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-600" />
            <h3 className="font-medium text-sm">Notifications</h3>
            {unreadNotifications.length > 0 && (
              <span className="px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full">
                {unreadNotifications.length}
              </span>
            )}
          </div>
        </div>

        {notifications.length > 0 ? (
          <div className="space-y-2">
            {notifications.slice(0, 4).map((notification) => {
              const config = getNotificationConfig(notification.type)
              const NotifIcon = config.icon

              return (
                <button
                  key={notification.id}
                  onClick={() => onViewNotification?.(notification)}
                  className={cn(
                    'w-full flex items-start gap-3 p-2 rounded-lg text-left transition-colors',
                    notification.isRead ? 'bg-muted/30' : 'bg-muted/50 hover:bg-muted'
                  )}
                >
                  <div className={cn('w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center', config.bg)}>
                    <NotifIcon className={cn('w-4 h-4', config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      'text-sm truncate',
                      !notification.isRead && 'font-medium'
                    )}>
                      {notification.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{notification.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{notification.time}</p>
                  </div>
                  {!notification.isRead && (
                    <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 mt-2" />
                  )}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-muted-foreground text-sm">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No notifications</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onViewHomework}
          className="flex items-center gap-3 p-4 bg-white rounded-lg border border-border hover:border-emerald-300 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-left">
            <p className="font-medium text-sm">Homework</p>
            <p className="text-xs text-muted-foreground">View assignments</p>
          </div>
        </button>

        <button
          onClick={onViewAttendance}
          className="flex items-center gap-3 p-4 bg-white rounded-lg border border-border hover:border-emerald-300 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-left">
            <p className="font-medium text-sm">Attendance</p>
            <p className="text-xs text-muted-foreground">View history</p>
          </div>
        </button>
      </div>

      {/* Emergency Contact */}
      <div className="bg-red-50 rounded-lg border border-red-200 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <Heart className="w-5 h-5 text-red-600" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-sm text-red-800">Emergency Contact</p>
            <p className="text-xs text-red-600">School Office: 07759-123456</p>
          </div>
          <a
            href="tel:07759123456"
            className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
          >
            Call
          </a>
        </div>
      </div>
    </div>
  )
}

// Compact version for multi-child view
export interface ParentDashboardCompactProps {
  children: Array<{
    child: ChildInfo
    todayStatus: TodayStatus
  }>
  onSelectChild?: (childId: string) => void
  className?: string
}

export function ParentDashboardCompact({
  children,
  onSelectChild,
  className,
}: ParentDashboardCompactProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <h2 className="font-semibold text-lg px-1">Your Children</h2>
      {children.map(({ child, todayStatus }) => {
        const attendanceConfig = getAttendanceConfig(todayStatus.attendance)
        const AttendanceIcon = attendanceConfig.icon

        return (
          <button
            key={child.id}
            onClick={() => onSelectChild?.(child.id)}
            className="w-full bg-white rounded-lg border border-border p-4 hover:border-emerald-300 transition-colors"
          >
            <div className="flex items-center gap-3">
              {child.photoUrl ? (
                <img
                  src={child.photoUrl}
                  alt={child.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                  <User className="w-6 h-6 text-emerald-600" />
                </div>
              )}
              <div className="flex-1 text-left">
                <p className="font-medium">{child.name}</p>
                <p className="text-sm text-muted-foreground">
                  Class {child.grade}-{child.section}
                </p>
              </div>
              <div className={cn(
                'px-3 py-1 rounded-full flex items-center gap-1 text-sm',
                attendanceConfig.bg,
                attendanceConfig.color
              )}>
                <AttendanceIcon className="w-3.5 h-3.5" />
                <span>{attendanceConfig.label}</span>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
