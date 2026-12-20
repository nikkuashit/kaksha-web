/**
 * DrivingMode - Simplified driving interface for bus drivers
 *
 * Features:
 * - Large, easy-to-tap buttons for gloved fingers
 * - Minimal distractions - essential info only
 * - One-tap status updates (Start Trip, At Stop, Complete)
 * - Student boarding checklist per stop
 * - Emergency SOS button
 * - Voice-friendly feedback
 * - Landscape-optimized layout
 */

import { intlLocale } from '@/lib/locale'
import { useState, useCallback, useMemo } from 'react'
import {
  Bus,
  Play,
  Square,
  MapPin,
  Users,
  Phone,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Navigation,
  Clock,
  UserCheck,
  UserX,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { cn } from '../../lib/utils'

// Types
export type TripStatus = 'not_started' | 'in_progress' | 'at_stop' | 'completed'
export type StudentBoardingStatus = 'waiting' | 'boarded' | 'absent' | 'dropped'

export interface RouteStop {
  id: string
  name: string
  sequence: number
  estimatedTime?: string
  students: StudentInfo[]
  isCompleted: boolean
  isCurrent: boolean
}

export interface StudentInfo {
  id: string
  name: string
  photoUrl?: string | null
  rollNumber: string
  grade: string
  section: string
  parentPhone: string
  boardingStatus: StudentBoardingStatus
}

export interface RouteInfo {
  id: string
  name: string
  busNumber: string
  totalStudents: number
  stops: RouteStop[]
}

export interface DrivingModeProps {
  route: RouteInfo
  tripStatus: TripStatus
  onStartTrip?: () => Promise<void>
  onCompleteTrip?: () => Promise<void>
  onArriveAtStop?: (stopId: string) => Promise<void>
  onLeaveStop?: (stopId: string) => Promise<void>
  onMarkStudentBoarded?: (studentId: string) => Promise<void>
  onMarkStudentAbsent?: (studentId: string) => Promise<void>
  onEmergency?: () => void
  onCallSchool?: () => void
  className?: string
}

function formatTime(timeString?: string): string {
  if (!timeString) return '--:--'
  const date = new Date(timeString)
  return date.toLocaleTimeString(intlLocale(), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function DrivingMode({
  route,
  tripStatus,
  onStartTrip,
  onCompleteTrip,
  onArriveAtStop,
  onLeaveStop,
  onMarkStudentBoarded,
  onMarkStudentAbsent,
  onEmergency,
  onCallSchool,
  className,
}: DrivingModeProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showStudentList, setShowStudentList] = useState(false)

  // Current stop
  const currentStop = useMemo(
    () => route.stops.find((s) => s.isCurrent),
    [route.stops]
  )

  // Next stop
  const nextStop = useMemo(
    () => route.stops.find((s) => !s.isCompleted && !s.isCurrent),
    [route.stops]
  )

  // Progress stats
  const stats = useMemo(() => {
    const completedStops = route.stops.filter((s) => s.isCompleted).length
    const totalBoarded = route.stops.reduce(
      (acc, stop) => acc + stop.students.filter((s) => s.boardingStatus === 'boarded').length,
      0
    )
    const totalDropped = route.stops.reduce(
      (acc, stop) => acc + stop.students.filter((s) => s.boardingStatus === 'dropped').length,
      0
    )
    return {
      completedStops,
      totalStops: route.stops.length,
      boarded: totalBoarded,
      dropped: totalDropped,
      total: route.totalStudents,
    }
  }, [route])

  // Play sound feedback
  const playSound = useCallback((type: 'success' | 'alert') => {
    if (!soundEnabled) return
    // In a real app, this would use the Web Audio API or audio files
    if (navigator.vibrate) {
      navigator.vibrate(type === 'success' ? [100] : [100, 50, 100])
    }
  }, [soundEnabled])

  // Handle actions with loading state
  const handleAction = async (action: () => Promise<void>) => {
    setIsLoading(true)
    try {
      await action()
      playSound('success')
    } catch (error) {
      console.error('Action failed:', error)
      playSound('alert')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStartTrip = () => {
    if (onStartTrip) handleAction(onStartTrip)
  }

  const handleCompleteTrip = () => {
    if (onCompleteTrip) handleAction(onCompleteTrip)
  }

  const handleArriveAtStop = () => {
    if (currentStop && onArriveAtStop) handleAction(() => onArriveAtStop(currentStop.id))
  }

  const handleLeaveStop = () => {
    if (currentStop && onLeaveStop) handleAction(() => onLeaveStop(currentStop.id))
  }

  const handleStudentBoarded = (studentId: string) => {
    if (onMarkStudentBoarded) handleAction(() => onMarkStudentBoarded(studentId))
  }

  const handleStudentAbsent = (studentId: string) => {
    if (onMarkStudentAbsent) handleAction(() => onMarkStudentAbsent(studentId))
  }

  return (
    <div className={cn('min-h-screen bg-gray-900 text-white', className)}>
      {/* Top Bar */}
      <div className="bg-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
            <Bus className="w-6 h-6 text-gray-900" />
          </div>
          <div>
            <p className="font-bold text-lg">{route.busNumber}</p>
            <p className="text-sm text-gray-400">{route.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Sound toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-3 rounded-lg bg-gray-700 hover:bg-gray-600"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {/* Emergency button */}
          <button
            onClick={onEmergency}
            className="px-4 py-3 bg-red-600 rounded-lg font-bold flex items-center gap-2 hover:bg-red-500"
          >
            <AlertTriangle className="w-5 h-5" />
            SOS
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Trip Status Card */}
        <div className="bg-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-4 h-4 rounded-full animate-pulse',
                tripStatus === 'not_started' && 'bg-gray-500',
                tripStatus === 'in_progress' && 'bg-green-500',
                tripStatus === 'at_stop' && 'bg-yellow-500',
                tripStatus === 'completed' && 'bg-blue-500'
              )} />
              <span className="text-lg font-medium">
                {tripStatus === 'not_started' && 'Ready to Start'}
                {tripStatus === 'in_progress' && 'Trip in Progress'}
                {tripStatus === 'at_stop' && 'At Stop'}
                {tripStatus === 'completed' && 'Trip Completed'}
              </span>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span>{stats.completedStops}/{stats.totalStops}</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4 text-green-400" />
                <span>{stats.boarded}/{stats.total}</span>
              </div>
            </div>
          </div>

          {/* Main Action Button */}
          {tripStatus === 'not_started' && (
            <button
              onClick={handleStartTrip}
              disabled={isLoading}
              className="w-full py-6 bg-green-600 rounded-xl font-bold text-2xl flex items-center justify-center gap-3 hover:bg-green-500 active:scale-98 disabled:opacity-50"
            >
              <Play className="w-8 h-8" />
              START TRIP
            </button>
          )}

          {tripStatus === 'in_progress' && !currentStop?.isCurrent && nextStop && (
            <button
              onClick={handleArriveAtStop}
              disabled={isLoading}
              className="w-full py-6 bg-yellow-600 rounded-xl font-bold text-2xl flex items-center justify-center gap-3 hover:bg-yellow-500 active:scale-98 disabled:opacity-50"
            >
              <MapPin className="w-8 h-8" />
              ARRIVED AT {nextStop.name.toUpperCase()}
            </button>
          )}

          {tripStatus === 'at_stop' && currentStop && (
            <div className="space-y-3">
              <div className="text-center mb-2">
                <p className="text-yellow-400 font-medium">Currently at</p>
                <p className="text-2xl font-bold">{currentStop.name}</p>
              </div>

              <button
                onClick={() => setShowStudentList(!showStudentList)}
                className="w-full py-4 bg-blue-600 rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-blue-500"
              >
                <Users className="w-6 h-6" />
                {currentStop.students.length} Students
                <ChevronRight className={cn(
                  'w-5 h-5 transition-transform',
                  showStudentList && 'rotate-90'
                )} />
              </button>

              <button
                onClick={handleLeaveStop}
                disabled={isLoading}
                className="w-full py-6 bg-green-600 rounded-xl font-bold text-2xl flex items-center justify-center gap-3 hover:bg-green-500 active:scale-98 disabled:opacity-50"
              >
                <Navigation className="w-8 h-8" />
                LEAVE STOP
              </button>
            </div>
          )}

          {tripStatus === 'in_progress' && stats.completedStops === stats.totalStops && (
            <button
              onClick={handleCompleteTrip}
              disabled={isLoading}
              className="w-full py-6 bg-blue-600 rounded-xl font-bold text-2xl flex items-center justify-center gap-3 hover:bg-blue-500 active:scale-98 disabled:opacity-50"
            >
              <Square className="w-8 h-8" />
              COMPLETE TRIP
            </button>
          )}

          {tripStatus === 'completed' && (
            <div className="text-center py-6">
              <CheckCircle2 className="w-16 h-16 mx-auto text-green-500 mb-3" />
              <p className="text-2xl font-bold text-green-400">Trip Complete!</p>
              <p className="text-gray-400">
                {stats.boarded} students picked up from {stats.totalStops} stops
              </p>
            </div>
          )}
        </div>

        {/* Student List (expanded) */}
        {showStudentList && currentStop && (
          <div className="bg-gray-800 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-lg mb-3">Students at {currentStop.name}</h3>
            {currentStop.students.map((student) => (
              <div
                key={student.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg',
                  student.boardingStatus === 'boarded' && 'bg-green-900/30 border border-green-600',
                  student.boardingStatus === 'absent' && 'bg-red-900/30 border border-red-600',
                  student.boardingStatus === 'waiting' && 'bg-gray-700'
                )}
              >
                {/* Photo */}
                {student.photoUrl ? (
                  <img
                    src={student.photoUrl}
                    alt={student.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center text-lg font-medium">
                    {getInitials(student.name)}
                  </div>
                )}

                {/* Info */}
                <div className="flex-1">
                  <p className="font-medium">{student.name}</p>
                  <p className="text-sm text-gray-400">
                    {student.grade}-{student.section} | #{student.rollNumber}
                  </p>
                </div>

                {/* Actions */}
                {student.boardingStatus === 'waiting' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStudentBoarded(student.id)}
                      className="p-4 bg-green-600 rounded-lg hover:bg-green-500"
                    >
                      <UserCheck className="w-6 h-6" />
                    </button>
                    <button
                      onClick={() => handleStudentAbsent(student.id)}
                      className="p-4 bg-red-600 rounded-lg hover:bg-red-500"
                    >
                      <UserX className="w-6 h-6" />
                    </button>
                  </div>
                )}

                {/* Status indicators */}
                {student.boardingStatus === 'boarded' && (
                  <div className="px-3 py-2 bg-green-600 rounded-lg flex items-center gap-1">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium">Boarded</span>
                  </div>
                )}
                {student.boardingStatus === 'absent' && (
                  <div className="px-3 py-2 bg-red-600 rounded-lg flex items-center gap-1">
                    <UserX className="w-5 h-5" />
                    <span className="font-medium">Absent</span>
                  </div>
                )}

                {/* Call parent */}
                <a
                  href={`tel:${student.parentPhone}`}
                  className="p-3 bg-gray-600 rounded-lg hover:bg-gray-500"
                >
                  <Phone className="w-5 h-5" />
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Route Progress */}
        <div className="bg-gray-800 rounded-xl p-4">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-400" />
            Route Progress
          </h3>
          <div className="space-y-2">
            {route.stops.map((stop, index) => (
              <div
                key={stop.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg',
                  stop.isCompleted && 'bg-green-900/20',
                  stop.isCurrent && 'bg-yellow-900/30 border border-yellow-600',
                  !stop.isCompleted && !stop.isCurrent && 'bg-gray-700/50'
                )}
              >
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center font-bold',
                  stop.isCompleted && 'bg-green-600',
                  stop.isCurrent && 'bg-yellow-600',
                  !stop.isCompleted && !stop.isCurrent && 'bg-gray-600'
                )}>
                  {stop.isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    index + 1
                  )}
                </div>
                <div className="flex-1">
                  <p className={cn(
                    'font-medium',
                    stop.isCompleted && 'text-green-400',
                    stop.isCurrent && 'text-yellow-400'
                  )}>
                    {stop.name}
                  </p>
                  <p className="text-sm text-gray-400">
                    {stop.students.length} students
                    {stop.estimatedTime && ` • ETA ${formatTime(stop.estimatedTime)}`}
                  </p>
                </div>
                {stop.isCurrent && (
                  <div className="px-2 py-1 bg-yellow-600 rounded text-xs font-bold">
                    CURRENT
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onCallSchool}
            className="py-4 bg-gray-700 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-gray-600"
          >
            <Phone className="w-5 h-5" />
            Call School
          </button>
          <button
            onClick={onEmergency}
            className="py-4 bg-red-900 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-red-800 border border-red-600"
          >
            <Shield className="w-5 h-5" />
            Emergency
          </button>
        </div>
      </div>
    </div>
  )
}

// Compact status card for dashboard
export interface DrivingStatusCardProps {
  route: RouteInfo
  tripStatus: TripStatus
  onStartDrivingMode?: () => void
  className?: string
}

export function DrivingStatusCard({
  route,
  tripStatus,
  onStartDrivingMode,
  className,
}: DrivingStatusCardProps) {
  const stats = useMemo(() => {
    const completedStops = route.stops.filter((s) => s.isCompleted).length
    const boarded = route.stops.reduce(
      (acc, stop) => acc + stop.students.filter((s) => s.boardingStatus === 'boarded').length,
      0
    )
    return { completedStops, totalStops: route.stops.length, boarded, total: route.totalStudents }
  }, [route])

  return (
    <div className={cn('bg-white rounded-lg border border-border p-4', className)}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
          <Bus className="w-6 h-6 text-yellow-600" />
        </div>
        <div className="flex-1">
          <p className="font-semibold">{route.busNumber}</p>
          <p className="text-sm text-muted-foreground">{route.name}</p>
        </div>
        <div className={cn(
          'px-2 py-1 rounded-full text-xs font-medium',
          tripStatus === 'not_started' && 'bg-gray-100 text-gray-600',
          tripStatus === 'in_progress' && 'bg-green-100 text-green-600',
          tripStatus === 'at_stop' && 'bg-yellow-100 text-yellow-600',
          tripStatus === 'completed' && 'bg-blue-100 text-blue-600'
        )}>
          {tripStatus === 'not_started' && 'Ready'}
          {tripStatus === 'in_progress' && 'In Transit'}
          {tripStatus === 'at_stop' && 'At Stop'}
          {tripStatus === 'completed' && 'Completed'}
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4 text-sm">
        <div className="flex items-center gap-1">
          <MapPin className="w-4 h-4 text-muted-foreground" />
          <span>{stats.completedStops}/{stats.totalStops} stops</span>
        </div>
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span>{stats.boarded}/{stats.total} students</span>
        </div>
      </div>

      <button
        onClick={onStartDrivingMode}
        className="w-full py-3 bg-yellow-500 text-gray-900 rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-yellow-400 transition-colors"
      >
        <Navigation className="w-5 h-5" />
        Enter Driving Mode
      </button>
    </div>
  )
}
