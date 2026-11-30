/**
 * PhotoGridAttendance - Visual photo-based attendance marking for teachers
 *
 * Features:
 * - Photo grid of students with tap-to-toggle attendance
 * - Long-press for marking leave with reason
 * - "All Present" one-tap completion
 * - Live counter showing present/absent counts
 * - Offline capability with sync indicators
 * - Success celebration on completion
 */

import { useState, useCallback, useMemo } from 'react'
import {
  Check,
  X,
  Clock,
  Users,
  CheckCircle2,
  RefreshCw,
  Save,
  User,
  UserCheck,
  UserX,
  Calendar,
} from 'lucide-react'
import { cn } from '../../../lib/utils'

export type AttendanceStatus = 'present' | 'absent' | 'leave'

export interface StudentAttendance {
  id: string
  name: string
  rollNumber: string
  photoUrl?: string | null
  status: AttendanceStatus
  leaveReason?: string
}

export interface PhotoGridAttendanceProps {
  students: StudentAttendance[]
  className?: string
  readonly?: boolean
  onChange?: (students: StudentAttendance[]) => void
  onSave?: (students: StudentAttendance[]) => Promise<void>
  onMarkAllPresent?: () => void
  classInfo?: {
    name: string
    section?: string
    subject?: string
  }
}

// Leave reason options
const LEAVE_REASONS = [
  'Medical Leave',
  'Family Emergency',
  'Personal Leave',
  'Exam Leave',
  'Other',
]

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getStatusColor(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'border-green-500 bg-green-50'
    case 'absent':
      return 'border-red-500 bg-red-50'
    case 'leave':
      return 'border-amber-500 bg-amber-50'
    default:
      return 'border-gray-200'
  }
}

function getStatusIcon(status: AttendanceStatus): typeof Check {
  switch (status) {
    case 'present':
      return Check
    case 'absent':
      return X
    case 'leave':
      return Calendar
    default:
      return User
  }
}

export function PhotoGridAttendance({
  students,
  className,
  readonly = false,
  onChange,
  onSave,
  onMarkAllPresent,
  classInfo,
}: PhotoGridAttendanceProps) {
  const [localStudents, setLocalStudents] = useState<StudentAttendance[]>(students)
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<StudentAttendance | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  // Attendance counts
  const counts = useMemo(() => {
    const present = localStudents.filter((s) => s.status === 'present').length
    const absent = localStudents.filter((s) => s.status === 'absent').length
    const leave = localStudents.filter((s) => s.status === 'leave').length
    return { present, absent, leave, total: localStudents.length }
  }, [localStudents])

  // Handle tap on student photo - toggle present/absent
  const handleTap = useCallback(
    (studentId: string) => {
      if (readonly) return

      setLocalStudents((prev) => {
        const updated = prev.map((s) => {
          if (s.id === studentId) {
            // Toggle: present -> absent -> present
            const newStatus: AttendanceStatus =
              s.status === 'present' ? 'absent' : 'present'
            return { ...s, status: newStatus, leaveReason: undefined }
          }
          return s
        })
        onChange?.(updated)
        return updated
      })

      // Haptic feedback (if available)
      if (navigator.vibrate) {
        navigator.vibrate(10)
      }
    },
    [readonly, onChange]
  )

  // Handle long-press - open leave dialog
  const handleLongPress = useCallback(
    (student: StudentAttendance) => {
      if (readonly) return
      setSelectedStudent(student)
      setLeaveDialogOpen(true)
    },
    [readonly]
  )

  // Mark student as on leave
  const handleMarkLeave = useCallback(
    (reason: string) => {
      if (!selectedStudent) return

      setLocalStudents((prev) => {
        const updated = prev.map((s) => {
          if (s.id === selectedStudent.id) {
            return { ...s, status: 'leave' as AttendanceStatus, leaveReason: reason }
          }
          return s
        })
        onChange?.(updated)
        return updated
      })

      setLeaveDialogOpen(false)
      setSelectedStudent(null)
    },
    [selectedStudent, onChange]
  )

  // Mark all present
  const handleMarkAllPresent = useCallback(() => {
    if (readonly) return

    setLocalStudents((prev) => {
      const updated = prev.map((s) => ({ ...s, status: 'present' as AttendanceStatus, leaveReason: undefined }))
      onChange?.(updated)
      return updated
    })

    onMarkAllPresent?.()

    // Haptic feedback
    if (navigator.vibrate) {
      navigator.vibrate([50, 50, 50])
    }
  }, [readonly, onChange, onMarkAllPresent])

  // Save attendance
  const handleSave = useCallback(async () => {
    if (!onSave) return

    setIsSaving(true)
    try {
      await onSave(localStudents)
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 3000)

      // Success haptic
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100])
      }
    } catch (error) {
      console.error('Failed to save attendance:', error)
    } finally {
      setIsSaving(false)
    }
  }, [localStudents, onSave])

  // Track long press
  const [pressTimer, setPressTimer] = useState<NodeJS.Timeout | null>(null)

  const handlePressStart = (student: StudentAttendance) => {
    const timer = setTimeout(() => {
      setPressTimer(null)
      handleLongPress(student)
    }, 500) // 500ms for long press
    setPressTimer(timer)
  }

  const handlePressEnd = (studentId: string) => {
    if (pressTimer) {
      clearTimeout(pressTimer)
      setPressTimer(null)
      handleTap(studentId)
    }
  }

  const handlePressCancel = () => {
    if (pressTimer) {
      clearTimeout(pressTimer)
      setPressTimer(null)
    }
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header with class info and counter */}
      <div className="bg-white rounded-lg border border-border p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          {/* Class info */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">
                {classInfo?.name || 'Attendance'}
                {classInfo?.section && ` - ${classInfo.section}`}
              </h2>
              {classInfo?.subject && (
                <p className="text-sm text-muted-foreground">{classInfo.subject}</p>
              )}
            </div>
          </div>

          {/* Counter */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-green-600">
                <UserCheck className="w-4 h-4" />
                <span className="font-semibold">{counts.present}</span>
              </div>
              <span className="text-muted-foreground">/</span>
              <span className="text-muted-foreground">{counts.total}</span>
            </div>
            {counts.absent > 0 && (
              <div className="flex items-center gap-1 text-red-600 text-sm">
                <UserX className="w-4 h-4" />
                <span>{counts.absent}</span>
              </div>
            )}
            {counts.leave > 0 && (
              <div className="flex items-center gap-1 text-amber-600 text-sm">
                <Calendar className="w-4 h-4" />
                <span>{counts.leave}</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        {!readonly && (
          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border">
            <button
              onClick={handleMarkAllPresent}
              className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              All Present
            </button>
            {onSave && (
              <button
                onClick={handleSave}
                disabled={isSaving}
                className={cn(
                  'ml-auto px-4 py-2 text-sm rounded-lg font-medium transition-colors flex items-center gap-2',
                  showSuccess
                    ? 'bg-green-600 text-white'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700',
                  isSaving && 'opacity-50 cursor-not-allowed'
                )}
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : showSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Attendance
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Photo Grid */}
      <div className="bg-white rounded-lg border border-border p-4">
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3">
          {localStudents.map((student) => {
            const StatusIcon = getStatusIcon(student.status)
            return (
              <button
                type="button"
                key={student.id}
                disabled={readonly}
                className={cn(
                  'relative aspect-square rounded-lg border-2 overflow-hidden cursor-pointer transition-all duration-150 p-0',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                  getStatusColor(student.status),
                  !readonly && 'hover:scale-105 active:scale-95'
                )}
                onPointerDown={() => handlePressStart(student)}
                onPointerUp={() => handlePressEnd(student.id)}
                onPointerLeave={handlePressCancel}
                onPointerCancel={handlePressCancel}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  // Keyboard activation (Enter/Space) has detail === 0; pointer taps are handled on pointer up
                  if (e.detail === 0) {handleTap(student.id)}
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ContextMenu' || e.key.toLowerCase() === 'l') {
                    e.preventDefault()
                    handleLongPress(student)
                  }
                }}
                aria-label={`${student.name}, roll ${student.rollNumber}, ${student.status}`}
                aria-pressed={student.status === 'present'}
              >
                {/* Photo or Initials */}
                {student.photoUrl ? (
                  <img
                    src={student.photoUrl}
                    alt={student.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-600 font-medium text-sm">
                    {getInitials(student.name)}
                  </div>
                )}

                {/* Status indicator */}
                <div
                  className={cn(
                    'absolute bottom-0 left-0 right-0 py-0.5 px-1 text-center text-xs font-medium flex items-center justify-center gap-0.5',
                    student.status === 'present' && 'bg-green-500 text-white',
                    student.status === 'absent' && 'bg-red-500 text-white',
                    student.status === 'leave' && 'bg-amber-500 text-white'
                  )}
                >
                  <StatusIcon className="w-3 h-3" aria-hidden="true" />
                  <span className="capitalize">{student.status}</span>
                </div>

                {/* Roll number badge */}
                <div className="absolute top-0.5 right-0.5 bg-black/60 text-white text-[10px] px-1 rounded">
                  {student.rollNumber}
                </div>
              </button>
            )
          })}
        </div>

        {/* Instructions */}
        <p className="text-xs text-muted-foreground text-center mt-4">
          Tap photo to toggle present/absent • Long-press (or press L) for leave
        </p>
      </div>

      {/* Leave Dialog */}
      {leaveDialogOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5">
            <h3 className="font-semibold text-lg text-foreground mb-2">
              Mark as Leave
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {selectedStudent.name} ({selectedStudent.rollNumber})
            </p>

            <div className="space-y-2">
              {LEAVE_REASONS.map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleMarkLeave(reason)}
                  className="w-full text-left px-4 py-3 rounded-lg border border-border hover:bg-muted/50 transition-colors text-sm"
                >
                  {reason}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setLeaveDialogOpen(false)
                setSelectedStudent(null)
              }}
              className="w-full mt-4 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Success Celebration */}
      {showSuccess && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-green-600 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-medium">Attendance Saved!</span>
          </div>
        </div>
      )}
    </div>
  )
}

// Compact version for quick view
export interface PhotoGridCompactProps {
  students: StudentAttendance[]
  className?: string
  maxVisible?: number
}

export function PhotoGridCompact({
  students,
  className,
  maxVisible = 6,
}: PhotoGridCompactProps) {
  const counts = useMemo(() => {
    const present = students.filter((s) => s.status === 'present').length
    return { present, total: students.length }
  }, [students])

  const visibleStudents = students.slice(0, maxVisible)
  const remainingCount = students.length - maxVisible

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex -space-x-2">
        {visibleStudents.map((student) => (
          <div
            key={student.id}
            className={cn(
              'w-8 h-8 rounded-full border-2 overflow-hidden',
              student.status === 'present'
                ? 'border-green-500'
                : student.status === 'absent'
                ? 'border-red-500'
                : 'border-amber-500'
            )}
          >
            {student.photoUrl ? (
              <img
                src={student.photoUrl}
                alt={student.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[10px] text-gray-600 font-medium">
                {getInitials(student.name)}
              </div>
            )}
          </div>
        ))}
        {remainingCount > 0 && (
          <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs text-gray-600 font-medium">
            +{remainingCount}
          </div>
        )}
      </div>
      <span className="text-sm text-muted-foreground">
        {counts.present}/{counts.total} present
      </span>
    </div>
  )
}
