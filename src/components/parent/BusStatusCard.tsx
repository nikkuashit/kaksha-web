/**
 * BusStatusCard - Glanceable status for parent dashboard
 * BMAD UX: Show child's bus status in < 2 seconds
 */

import { intlLocale } from '@/lib/locale'
import { Bus, Clock, MapPin, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

export type BusStatusType = 'not_started' | 'in_progress' | 'completed' | 'delayed'
export type BoardingStatus = 'not_boarded' | 'boarded' | 'alighted'

export interface BusStatusData {
  status: BusStatusType
  busNumber: string
  routeName: string
  eta?: string // "7:45-7:50 AM" (range, not precise)
  currentStop?: string
  totalStops: number
  completedStops: number
  boardingStatus?: BoardingStatus
  lastUpdate: string
}

export interface BusStatusCardProps {
  data: BusStatusData
  onClick?: () => void
  className?: string
}

function getStatusColor(status: BusStatusType): string {
  switch (status) {
    case 'in_progress':
      return 'bg-green-50 border-green-200'
    case 'delayed':
      return 'bg-orange-50 border-orange-200'
    case 'completed':
      return 'bg-blue-50 border-blue-200'
    default:
      return 'bg-gray-50 border-gray-200'
  }
}

function getStatusIcon(status: BusStatusType) {
  switch (status) {
    case 'in_progress':
      return <Bus className="w-5 h-5 text-green-600" />
    case 'delayed':
      return <AlertCircle className="w-5 h-5 text-orange-600" />
    case 'completed':
      return <CheckCircle2 className="w-5 h-5 text-blue-600" />
    default:
      return <Bus className="w-5 h-5 text-gray-400" />
  }
}

function getStatusText(status: BusStatusType): string {
  switch (status) {
    case 'in_progress':
      return 'On the way'
    case 'delayed':
      return 'Delayed'
    case 'completed':
      return 'Completed'
    default:
      return 'Not started'
  }
}

function getBoardingText(status: BoardingStatus): { text: string; color: string } {
  switch (status) {
    case 'boarded':
      return { text: 'SAFE - Boarded', color: 'text-green-700' }
    case 'alighted':
      return { text: 'SAFE - Reached school', color: 'text-green-700' }
    default:
      return { text: 'Waiting', color: 'text-gray-600' }
  }
}

export function BusStatusCard({ data, onClick, className }: BusStatusCardProps) {
  const boardingInfo = data.boardingStatus ? getBoardingText(data.boardingStatus) : null

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-lg border-2 p-4 transition-all hover:shadow-md',
        getStatusColor(data.status),
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {getStatusIcon(data.status)}
          <div>
            <p className="font-semibold text-gray-900">{data.routeName}</p>
            <p className="text-sm text-gray-600">Bus {data.busNumber}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Status</p>
          <p className="text-sm font-medium text-gray-900">{getStatusText(data.status)}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
          <span>Stop {data.completedStops}/{data.totalStops}</span>
          <span>{Math.round((data.completedStops / data.totalStops) * 100)}%</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-500',
              data.status === 'in_progress' && 'bg-green-600',
              data.status === 'delayed' && 'bg-orange-600',
              data.status === 'completed' && 'bg-blue-600'
            )}
            style={{ width: `${(data.completedStops / data.totalStops) * 100}%` }}
          />
        </div>
      </div>

      {/* ETA or Boarding Status */}
      {data.eta && data.status === 'in_progress' && (
        <div className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200">
          <Clock className="w-4 h-4 text-gray-600" />
          <div>
            <p className="text-xs text-gray-500">Usually arrives</p>
            <p className="text-sm font-semibold text-gray-900">{data.eta}</p>
          </div>
        </div>
      )}

      {/* Boarding Status - SAFE word prominent */}
      {boardingInfo && (
        <div className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200 mt-2">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          <p className={cn('text-sm font-bold', boardingInfo.color)}>
            {boardingInfo.text}
          </p>
        </div>
      )}

      {/* Current Stop */}
      {data.currentStop && data.status === 'in_progress' && (
        <div className="flex items-center gap-2 mt-2">
          <MapPin className="w-4 h-4 text-gray-500" />
          <p className="text-xs text-gray-600">Next: {data.currentStop}</p>
        </div>
      )}

      {/* Last Update */}
      <p className="text-xs text-gray-500 mt-2">
        Updated: {new Date(data.lastUpdate).toLocaleTimeString(intlLocale(), {
          hour: '2-digit',
          minute: '2-digit'
        })}
      </p>
    </button>
  )
}
