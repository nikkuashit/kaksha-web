/**
 * AttendanceCounter Component
 * Live counter showing present/total students
 */

import { Users, UserCheck, UserX, TrendingUp } from 'lucide-react'
import { cn } from '../../../lib/utils'

interface AttendanceCounterProps {
  total: number
  present: number
  absent: number
  late: number
  excused: number
  className?: string
}

export function AttendanceCounter({
  total,
  present,
  absent,
  late,
  excused,
  className,
}: AttendanceCounterProps) {
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0

  return (
    <div className={cn('bg-white rounded-xl border border-border p-4', className)}>
      <div className="flex items-center justify-between">
        {/* Main Counter */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary/10 rounded-lg">
            <Users className="w-6 h-6 text-primary" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-foreground">{present}</span>
              <span className="text-xl text-muted-foreground">/ {total}</span>
              <span className="text-sm font-medium text-muted-foreground">Present</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all duration-300',
                    percentage >= 90 ? 'bg-green-500' : percentage >= 75 ? 'bg-amber-500' : 'bg-red-500'
                  )}
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="text-sm font-medium text-muted-foreground">{percentage}%</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-green-600" />
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">{present}</div>
              <div className="text-[10px] text-muted-foreground uppercase">Present</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <UserX className="w-4 h-4 text-red-600" />
            <div className="text-center">
              <div className="text-lg font-bold text-red-600">{absent}</div>
              <div className="text-[10px] text-muted-foreground uppercase">Absent</div>
            </div>
          </div>

          {(late > 0 || excused > 0) && (
            <>
              {late > 0 && (
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  <div className="text-center">
                    <div className="text-lg font-bold text-amber-600">{late}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Late</div>
                  </div>
                </div>
              )}
              {excused > 0 && (
                <div className="flex items-center gap-1.5">
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">{excused}</div>
                    <div className="text-[10px] text-muted-foreground uppercase">Excused</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
