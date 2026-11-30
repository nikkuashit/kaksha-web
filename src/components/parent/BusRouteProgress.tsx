/**
 * BusRouteProgress - Visual stop progress bar
 * BMAD UX: "Stop 3/8" progress indicator
 */

import { MapPin, CheckCircle2, Circle, Navigation } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface RouteStop {
  id: string
  name: string
  sequence: number
  status: 'pending' | 'current' | 'completed'
  etaRange?: string // "7:45-7:50 AM"
  isStudentStop?: boolean
}

export interface BusRouteProgressProps {
  stops: RouteStop[]
  currentStopIndex: number
  className?: string
  compact?: boolean
}

export function BusRouteProgress({
  stops,
  currentStopIndex,
  className,
  compact = false
}: BusRouteProgressProps) {
  const totalStops = stops.length
  const completedStops = stops.filter(s => s.status === 'completed').length

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <Navigation className="w-4 h-4 text-gray-600" />
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>Stop {currentStopIndex + 1} of {totalStops}</span>
            <span>{Math.round(((currentStopIndex + 1) / totalStops) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-600 transition-all duration-500"
              style={{ width: `${((currentStopIndex + 1) / totalStops) * 100}%` }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Route Progress</h3>
        <span className="text-sm text-gray-600">
          {completedStops}/{totalStops} stops
        </span>
      </div>

      {/* Stops List */}
      <div className="relative">
        {stops.map((stop, index) => {
          const isLast = index === stops.length - 1
          const isPast = stop.status === 'completed'
          const isCurrent = stop.status === 'current'

          return (
            <div key={stop.id} className="relative">
              {/* Connector Line */}
              {!isLast && (
                <div
                  className={cn(
                    'absolute left-3 top-6 w-0.5 h-full',
                    isPast ? 'bg-green-400' : 'bg-gray-200'
                  )}
                />
              )}

              <div
                className={cn(
                  'relative flex items-start gap-3 py-2',
                  stop.isStudentStop && 'bg-blue-50 -mx-2 px-2 rounded-lg'
                )}
              >
                {/* Stop Icon */}
                <div
                  className={cn(
                    'relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
                    isPast && 'bg-green-500',
                    isCurrent && 'bg-blue-500 ring-4 ring-blue-100 animate-pulse',
                    !isPast && !isCurrent && 'bg-gray-200'
                  )}
                >
                  {isPast ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  ) : isCurrent ? (
                    <Navigation className="w-3 h-3 text-white" />
                  ) : (
                    <Circle className="w-2.5 h-2.5 text-gray-500" />
                  )}
                </div>

                {/* Stop Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className={cn(
                        'font-medium text-sm truncate',
                        isPast && 'text-gray-500 line-through',
                        isCurrent && 'text-blue-700',
                        !isPast && !isCurrent && 'text-gray-900'
                      )}
                    >
                      {stop.name}
                    </p>
                    {stop.isStudentStop && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                        Your Stop
                      </span>
                    )}
                    {isCurrent && !stop.isStudentStop && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                        Current
                      </span>
                    )}
                  </div>

                  {/* ETA Range */}
                  {stop.etaRange && !isPast && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      Usually arrives: {stop.etaRange}
                    </p>
                  )}
                </div>

                {/* Sequence Number */}
                <span className="text-xs text-gray-400 font-medium">
                  #{stop.sequence}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
