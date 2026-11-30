/**
 * StudentPhotoCard Component
 * Individual student card for photo-grid attendance
 * Shows student photo, name, and attendance state
 */

import { useRef } from 'react'
import { Check, X, Calendar } from 'lucide-react'
import { cn } from '../../../lib/utils'
import type { AttendanceStatus } from '../../../types/attendance.types'

interface StudentPhotoCardProps {
  studentId: string
  studentName: string
  photoUrl?: string
  rollNumber: string
  status: AttendanceStatus | null
  onTap: (status: AttendanceStatus) => void
  onLongPress: () => void
  className?: string
}

const STATUS_STYLES: Record<AttendanceStatus, { border: string; icon?: React.ElementType; iconBg: string }> = {
  present: {
    border: 'border-[#34C759] border-2',
    icon: Check,
    iconBg: 'bg-[#34C759]',
  },
  absent: {
    border: 'border-[#FF3B30] border-2',
    icon: X,
    iconBg: 'bg-[#FF3B30]',
  },
  late: {
    border: 'border-[#FF9500] border-2',
    icon: Calendar,
    iconBg: 'bg-[#FF9500]',
  },
  excused: {
    border: 'border-[#FF9500] border-2',
    icon: Calendar,
    iconBg: 'bg-[#FF9500]',
  },
}

const STATUS_LABEL: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  excused: 'Excused',
}

export function StudentPhotoCard({
  studentId,
  studentName,
  photoUrl,
  rollNumber,
  status,
  onTap,
  onLongPress,
  className,
}: StudentPhotoCardProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressedRef = useRef(false)

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const toggle = () => onTap(status === 'present' ? 'absent' : 'present')

  const handlePointerDown = () => {
    longPressedRef.current = false
    clearTimer()
    timerRef.current = setTimeout(() => {
      longPressedRef.current = true
      timerRef.current = null
      onLongPress()
    }, 500)
  }

  const handleClick = (e: React.MouseEvent) => {
    clearTimer()
    // Pointer long-press already handled; keyboard activation has detail === 0
    if (longPressedRef.current && e.detail !== 0) {
      longPressedRef.current = false
      return
    }
    toggle()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Keyboard alternative to long-press: context-menu key or "L"
    if (e.key === 'ContextMenu' || e.key.toLowerCase() === 'l') {
      e.preventDefault()
      onLongPress()
    }
  }

  const currentStyle = status ? STATUS_STYLES[status] : null
  const Icon = currentStyle?.icon
  const statusText = status ? STATUS_LABEL[status] : 'Not marked'

  return (
    <button
      type="button"
      data-student-id={studentId}
      aria-pressed={status === 'present'}
      aria-label={`${studentName}, roll ${rollNumber}, ${statusText}`}
      className={cn(
        'relative flex flex-col items-center gap-1.5 cursor-pointer select-none rounded-lg p-1 bg-transparent',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        className
      )}
      onPointerDown={handlePointerDown}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      onContextMenu={(e) => e.preventDefault()}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {/* Photo Container */}
      <div
        className={cn(
          'relative w-20 h-20 rounded-lg overflow-hidden transition-all duration-200',
          currentStyle?.border || 'border border-gray-300',
          'hover:shadow-md'
        )}
      >
        {/* Student Photo or Initials */}
        {photoUrl ? (
          <img src={photoUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            <span className="text-xl font-semibold text-primary">
              {studentName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </span>
          </div>
        )}

        {/* Status Icon Overlay */}
        {Icon && (
          <div
            className={cn(
              'absolute top-1 right-1 rounded-full p-0.5',
              currentStyle.iconBg,
              'shadow-sm'
            )}
          >
            <Icon className="w-3.5 h-3.5 text-white" strokeWidth={3} aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Student Info */}
      <div className="text-center">
        <p className="text-xs font-medium text-foreground truncate max-w-[80px]" title={studentName}>
          {studentName}
        </p>
        <p className="text-[10px] text-muted-foreground">{rollNumber}</p>
        <p
          className={cn(
            'text-xs font-semibold',
            status === 'present' && 'text-green-700',
            status === 'absent' && 'text-red-700',
            (status === 'late' || status === 'excused') && 'text-amber-700',
            !status && 'text-muted-foreground'
          )}
        >
          {statusText}
        </p>
      </div>
    </button>
  )
}
