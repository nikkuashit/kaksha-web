/**
 * LiveBusTracker - Real-time bus tracking for parents
 *
 * Features:
 * - Live map with bus location (placeholder - actual map requires leaflet/mapbox)
 * - Route progress visualization
 * - ETA calculation
 * - Stop progress with markers
 * - Notification of approaching bus
 * - Child boarding status
 */

import { intlLocale } from '@/lib/locale'
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Bus,
  MapPin,
  Clock,
  Navigation,
  User,
  CheckCircle2,
  AlertTriangle,
  Phone,
  RefreshCw,
  ChevronRight,
} from 'lucide-react'
import { cn } from '../../lib/utils'

export type BusStatus = 'not_started' | 'in_transit' | 'at_stop' | 'completed' | 'delayed'
export type ChildBoardingStatus = 'not_boarded' | 'boarded' | 'dropped'

export interface BusStop {
  id: string
  name: string
  sequence: number
  estimatedTime: string
  actualTime?: string
  status: 'pending' | 'arrived' | 'departed' | 'skipped'
  coordinates?: { lat: number; lng: number }
}

export interface ChildInfo {
  id: string
  name: string
  className: string
  photoUrl?: string
  stopName: string
  boardingStatus: ChildBoardingStatus
  boardedTime?: string
  droppedTime?: string
}

export interface BusRoute {
  id: string
  busNumber: string
  driverName: string
  driverPhone: string
  helperName?: string
  helperPhone?: string
  currentLocation?: { lat: number; lng: number }
  status: BusStatus
  stops: BusStop[]
  currentStopIndex: number
  children: ChildInfo[]
  routeType: 'pickup' | 'drop'
  lastUpdated: string
}

export interface LiveBusTrackerProps {
  route: BusRoute
  childId?: string
  className?: string
  compact?: boolean
  onRefresh?: () => Promise<void>
  onCallDriver?: () => void
}

function formatTime(time: string): string {
  const date = new Date(time)
  return date.toLocaleTimeString(intlLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function getStatusColor(status: BusStatus): string {
  switch (status) {
    case 'in_transit':
      return 'text-green-600'
    case 'at_stop':
      return 'text-blue-600'
    case 'delayed':
      return 'text-amber-600'
    case 'completed':
      return 'text-gray-500'
    default:
      return 'text-gray-400'
  }
}

function getStatusLabel(status: BusStatus): string {
  switch (status) {
    case 'not_started':
      return 'Not Started'
    case 'in_transit':
      return 'On the Way'
    case 'at_stop':
      return 'At Stop'
    case 'delayed':
      return 'Delayed'
    case 'completed':
      return 'Route Completed'
    default:
      return 'Unknown'
  }
}

function getBoardingStatusLabel(status: ChildBoardingStatus): string {
  switch (status) {
    case 'boarded':
      return 'Safely Boarded'
    case 'dropped':
      return 'Safely Dropped'
    default:
      return 'Waiting'
  }
}

export function LiveBusTracker({
  route,
  childId,
  className,
  compact = false,
  onRefresh,
  onCallDriver,
}: LiveBusTrackerProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  // Find child info
  const childInfo = useMemo(() => {
    if (!childId) return route.children[0]
    return route.children.find((c) => c.id === childId) || route.children[0]
  }, [route.children, childId])

  // Find child's stop
  const childStop = useMemo(() => {
    return route.stops.find((s) => s.name === childInfo?.stopName)
  }, [route.stops, childInfo])

  // Calculate ETA
  const eta = useMemo(() => {
    if (!childStop) return null
    if (childStop.status === 'arrived' || childStop.status === 'departed') return null
    return childStop.estimatedTime
  }, [childStop])

  // Progress percentage
  const progress = useMemo(() => {
    const completedStops = route.stops.filter(
      (s) => s.status === 'arrived' || s.status === 'departed'
    ).length
    return Math.round((completedStops / route.stops.length) * 100)
  }, [route.stops])

  // The interval below outlives renders: always call the latest onRefresh, not the first one.
  const onRefreshRef = useRef(onRefresh)
  useEffect(() => {
    onRefreshRef.current = onRefresh
  }, [onRefresh])

  // Refresh handler
  const handleRefresh = async () => {
    const refresh = onRefreshRef.current
    if (!refresh) return
    setIsRefreshing(true)
    try {
      await refresh()
      setLastRefresh(new Date())
    } finally {
      setIsRefreshing(false)
    }
  }

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (route.status === 'in_transit' || route.status === 'at_stop') {
        handleRefresh()
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [route.status])

  if (compact) {
    return (
      <div
        className={cn(
          'bg-white rounded-lg border border-border p-4',
          className
        )}
      >
        <div className="flex items-center gap-3">
          {/* Bus Icon with status */}
          <div
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center',
              route.status === 'in_transit' && 'bg-green-100',
              route.status === 'at_stop' && 'bg-blue-100',
              route.status === 'delayed' && 'bg-amber-100',
              route.status === 'not_started' && 'bg-gray-100',
              route.status === 'completed' && 'bg-gray-100'
            )}
          >
            <Bus className={cn('w-6 h-6', getStatusColor(route.status))} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                Bus #{route.busNumber}
              </span>
              <span
                className={cn(
                  'text-xs px-2 py-0.5 rounded-full',
                  route.status === 'in_transit' && 'bg-green-100 text-green-700',
                  route.status === 'at_stop' && 'bg-blue-100 text-blue-700',
                  route.status === 'delayed' && 'bg-amber-100 text-amber-700',
                  route.status === 'not_started' && 'bg-gray-100 text-gray-600',
                  route.status === 'completed' && 'bg-gray-100 text-gray-600'
                )}
              >
                {getStatusLabel(route.status)}
              </span>
            </div>
            {childInfo && (
              <div className="flex items-center gap-2 mt-1">
                <div
                  className={cn(
                    'text-sm',
                    childInfo.boardingStatus === 'boarded' && 'text-green-600',
                    childInfo.boardingStatus === 'dropped' && 'text-blue-600',
                    childInfo.boardingStatus === 'not_boarded' &&
                      'text-muted-foreground'
                  )}
                >
                  {childInfo.name}: {getBoardingStatusLabel(childInfo.boardingStatus)}
                </div>
              </div>
            )}
          </div>

          {/* ETA or Action */}
          <div className="text-right">
            {eta && (
              <div className="text-sm">
                <p className="text-muted-foreground">ETA</p>
                <p className="font-semibold text-foreground">{formatTime(eta)}</p>
              </div>
            )}
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </div>
    )
  }

  // Full view
  return (
    <div className={cn('space-y-4', className)}>
      {/* Header Card */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        {/* Bus Status Banner */}
        <div
          className={cn(
            'px-5 py-4',
            route.status === 'in_transit' && 'bg-green-500',
            route.status === 'at_stop' && 'bg-blue-500',
            route.status === 'delayed' && 'bg-amber-500',
            route.status === 'not_started' && 'bg-gray-400',
            route.status === 'completed' && 'bg-gray-500'
          )}
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <Bus className="w-6 h-6" />
              <div>
                <h2 className="font-semibold text-lg">Bus #{route.busNumber}</h2>
                <p className="text-sm opacity-90">{getStatusLabel(route.status)}</p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-full hover:bg-white/20 transition-colors"
            >
              <RefreshCw
                className={cn('w-5 h-5', isRefreshing && 'animate-spin')}
              />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="px-5 py-3 border-b border-border">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">Route Progress</span>
            <span className="font-medium text-foreground">{progress}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full transition-all duration-500',
                route.status === 'in_transit' && 'bg-green-500',
                route.status === 'at_stop' && 'bg-blue-500',
                route.status === 'delayed' && 'bg-amber-500',
                route.status === 'completed' && 'bg-gray-400'
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Child Status */}
        {childInfo && (
          <div className="px-5 py-4">
            <div className="flex items-center gap-4">
              {/* Child Photo */}
              <div className="relative">
                {childInfo.photoUrl ? (
                  <img
                    src={childInfo.photoUrl}
                    alt={childInfo.name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-white shadow"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center border-2 border-white shadow">
                    <User className="w-7 h-7 text-emerald-600" />
                  </div>
                )}
                <div
                  className={cn(
                    'absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center',
                    childInfo.boardingStatus === 'boarded' && 'bg-green-500',
                    childInfo.boardingStatus === 'dropped' && 'bg-blue-500',
                    childInfo.boardingStatus === 'not_boarded' && 'bg-gray-300'
                  )}
                >
                  <CheckCircle2 className="w-3 h-3 text-white" />
                </div>
              </div>

              {/* Child Info */}
              <div className="flex-1">
                <p className="font-semibold text-foreground">{childInfo.name}</p>
                <p className="text-sm text-muted-foreground">{childInfo.className}</p>
                <p
                  className={cn(
                    'text-sm font-medium mt-1',
                    childInfo.boardingStatus === 'boarded' && 'text-green-600',
                    childInfo.boardingStatus === 'dropped' && 'text-blue-600',
                    childInfo.boardingStatus === 'not_boarded' && 'text-muted-foreground'
                  )}
                >
                  {getBoardingStatusLabel(childInfo.boardingStatus)}
                  {childInfo.boardedTime && ` at ${formatTime(childInfo.boardedTime)}`}
                  {childInfo.droppedTime && ` at ${formatTime(childInfo.droppedTime)}`}
                </p>
              </div>

              {/* ETA */}
              {eta && childInfo.boardingStatus === 'not_boarded' && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">ETA</p>
                  <p className="text-xl font-bold text-foreground">
                    {formatTime(eta)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Map Placeholder - In production, use Leaflet or Mapbox */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="h-48 bg-gray-100 flex items-center justify-center">
          <div className="text-center text-muted-foreground">
            <Navigation className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Live Map View</p>
            <p className="text-xs">(Requires map integration)</p>
          </div>
        </div>
      </div>

      {/* Route Stops */}
      <div className="bg-white rounded-xl border border-border">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="font-semibold text-foreground">Route Stops</h3>
        </div>
        <div className="px-5 py-4">
          <div className="space-y-0">
            {route.stops.map((stop, index) => {
              const isChildStop = childInfo?.stopName === stop.name
              const isPast =
                stop.status === 'arrived' || stop.status === 'departed'
              const isCurrent = index === route.currentStopIndex

              return (
                <div key={stop.id} className="relative">
                  {/* Connector Line */}
                  {index < route.stops.length - 1 && (
                    <div
                      className={cn(
                        'absolute left-3 top-6 w-0.5 h-full -translate-x-1/2',
                        isPast ? 'bg-green-400' : 'bg-gray-200'
                      )}
                    />
                  )}

                  <div
                    className={cn(
                      'relative flex items-start gap-3 py-3',
                      isChildStop && 'bg-emerald-50 -mx-5 px-5 rounded-lg'
                    )}
                  >
                    {/* Stop Marker */}
                    <div
                      className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
                        isPast && 'bg-green-500',
                        isCurrent && 'bg-blue-500 animate-pulse',
                        !isPast && !isCurrent && 'bg-gray-200'
                      )}
                    >
                      {isPast ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                      ) : (
                        <MapPin className="w-3 h-3 text-gray-500" />
                      )}
                    </div>

                    {/* Stop Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={cn(
                            'font-medium truncate',
                            isPast
                              ? 'text-gray-500'
                              : isCurrent
                              ? 'text-blue-600'
                              : 'text-foreground'
                          )}
                        >
                          {stop.name}
                        </p>
                        {isChildStop && (
                          <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">
                            Your Stop
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <Clock className="w-3 h-3 inline mr-1" />
                        {stop.actualTime
                          ? formatTime(stop.actualTime)
                          : `ETA: ${formatTime(stop.estimatedTime)}`}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Driver Contact */}
      <div className="bg-white rounded-xl border border-border p-5">
        <h3 className="font-semibold text-foreground mb-3">Driver Contact</h3>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
              <User className="w-5 h-5 text-gray-600" />
            </div>
            <div>
              <p className="font-medium text-foreground">{route.driverName}</p>
              <p className="text-sm text-muted-foreground">Driver</p>
            </div>
          </div>
          <button
            onClick={onCallDriver}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span className="text-sm font-medium">Call</span>
          </button>
        </div>

        {route.helperName && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <User className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">{route.helperName}</p>
                <p className="text-sm text-muted-foreground">Helper</p>
              </div>
            </div>
            {route.helperPhone && (
              <a
                href={`tel:${route.helperPhone}`}
                className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Phone className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Call</span>
              </a>
            )}
          </div>
        )}
      </div>

      {/* Last Updated */}
      <p className="text-center text-xs text-muted-foreground">
        Last updated: {formatTime(route.lastUpdated)}
      </p>
    </div>
  )
}

// Compact status card for dashboard
export interface BusStatusCardProps {
  route: BusRoute
  childName?: string
  onClick?: () => void
  className?: string
}

export function BusStatusCard({
  route,
  childName,
  onClick,
  className,
}: BusStatusCardProps) {
  const child = route.children.find((c) => c.name === childName) || route.children[0]

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left bg-white rounded-lg border border-border p-4 hover:shadow-md transition-all',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'w-12 h-12 rounded-full flex items-center justify-center',
            route.status === 'in_transit' && 'bg-green-100',
            route.status === 'at_stop' && 'bg-blue-100',
            route.status === 'delayed' && 'bg-amber-100',
            route.status === 'not_started' && 'bg-gray-100',
            route.status === 'completed' && 'bg-gray-100'
          )}
        >
          <Bus className={cn('w-6 h-6', getStatusColor(route.status))} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground">Bus #{route.busNumber}</p>
          {child && (
            <p
              className={cn(
                'text-sm',
                child.boardingStatus === 'boarded'
                  ? 'text-green-600'
                  : child.boardingStatus === 'dropped'
                  ? 'text-blue-600'
                  : 'text-muted-foreground'
              )}
            >
              {child.name}: {getBoardingStatusLabel(child.boardingStatus)}
            </p>
          )}
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      </div>
    </button>
  )
}
