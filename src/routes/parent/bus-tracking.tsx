/**
 * Parent Bus Tracking Page (canonical; /parent/bus-tracking-enhanced redirects here)
 * BMAD UX Specification
 *
 * Features:
 * - Parent sees child's bus status in < 2 seconds
 * - Live map with bus icon, smooth movement
 * - Progress bar: "Stop 3/8"
 * - ETA ranges (not precise): "Usually arrives 7:45-7:50 AM"
 * - Proactive notifications: "Bus 2 min away", "Aarav safely boarded", "Reached school safely"
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useRef } from 'react'
import { RefreshCw, Phone, User } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'
import { useMyChildren } from '@/hooks/useParentDashboard'
import { useSelectedChild } from '@/hooks/useSelectedChild'
import { ChildSelect } from '@/components/parent/ChildSelect'
import { ParentLayout } from '@/components/layouts/ParentLayout'
import { BusRouteProgress, BMADBusStatusCard, LiveBusTrackerMap } from '@/components/parent'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/loading-skeleton'
import type { BusLocation, BusMapStop } from '@/components/parent'
import type { RouteStop } from '@/components/parent'

export const Route = createFileRoute('/parent/bus-tracking')({
  component: ParentBusTracking,
})

interface StudentBusLocation {
  status: 'not_started' | 'in_progress'
  message?: string
  route?: string
  stop?: string
  route_stops?: {
    id: string
    name: string
    sequence: number
    status: 'completed' | 'current' | 'pending'
    latitude: number | null
    longitude: number | null
    is_student_stop: boolean
  }[]
  trip?: {
    id: string
    route_name: string
    vehicle_number: string
    driver_name: string
    driver_phone: string
    start_time: string
  }
  current_location?: {
    latitude: number | null
    longitude: number | null
    last_update: string | null
  }
  student_stop?: {
    name: string
    latitude: number | null
    longitude: number | null
    eta_minutes: number | null
  }
}

function ParentBusTracking() {
  const [busData, setBusData] = useState<StudentBusLocation | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  // A ref, not state: the 30s interval keeps calling the first render's fetchBusLocation,
  // which would otherwise read a stale `lastNotification` forever and re-toast every poll.
  const lastNotificationRef = useRef<string>('')

  const [routeStops, setRouteStops] = useState<RouteStop[]>([])

  // Use the selected child (query param / stored), falling back to the parent's first child
  const { data: childrenData } = useMyChildren()
  const { studentId, select: setStudentId } = useSelectedChild(
    childrenData?.children,
    new URLSearchParams(window.location.search).get('student_id'),
  )

  // Fetch bus location
  const fetchBusLocation = async () => {
    if (!studentId) {
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/transport/tracking/student_bus_location/`,
        { params: { student_id: studentId } }
      )
      const data = response.data
      setBusData(data)

      // Trigger notifications based on status
      checkForNotifications(data)

      // Route stops come from the API (ordered, with completed/current/pending status)
      if (data.status === 'in_progress' && data.trip) {
        setRouteStops(
          (data.route_stops ?? []).map((rs) => ({
            id: rs.id,
            name: rs.name,
            sequence: rs.sequence,
            status: rs.status,
            ...(rs.is_student_stop
              ? { isStudentStop: true, etaRange: formatETARange(data.student_stop?.eta_minutes) }
              : {}),
          }))
        )
      }
    } catch (err) {
      console.error('Failed to fetch bus location:', err)
      setError('Failed to load bus location. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Check for notification triggers
  const checkForNotifications = (data: StudentBusLocation) => {
    if (data.status !== 'in_progress') {
      lastNotificationRef.current = ''
      return
    }

    const eta = data.student_stop?.eta_minutes
    if (eta && eta <= 2) {
      if (lastNotificationRef.current !== 'approaching') {
        toast.success('Bus is 2 minutes away from your stop!', {
          icon: '🚌',
          duration: 5000,
        })
        lastNotificationRef.current = 'approaching'
      }
    } else {
      // Bus moved away again (or no ETA): allow a fresh notification next approach
      lastNotificationRef.current = ''
    }
  }

  // Format ETA as range
  const formatETARange = (minutes: number | null | undefined): string | undefined => {
    if (!minutes) return undefined

    const now = new Date()
    const etaTime = new Date(now.getTime() + minutes * 60000)
    const startTime = new Date(etaTime.getTime() - 2.5 * 60000) // -2.5 min
    const endTime = new Date(etaTime.getTime() + 2.5 * 60000) // +2.5 min

    const formatTime = (date: Date) => {
      return date.toLocaleTimeString(intlLocale(), {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    }

    return `${formatTime(startTime)}-${formatTime(endTime)}`
  }

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh || !studentId) return

    const interval = setInterval(() => {
      fetchBusLocation()
    }, 30000)

    return () => clearInterval(interval)
  }, [autoRefresh, studentId])

  // Initial fetch
  useEffect(() => {
    if (studentId) {
      fetchBusLocation()
    }
  }, [studentId])

  const handleRefresh = () => {
    fetchBusLocation()
  }

  const handleCallDriver = () => {
    if (busData?.trip?.driver_phone) {
      window.location.href = `tel:${busData.trip.driver_phone}`
    }
  }

  return (
    <ParentLayout>
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Bus Tracking</h1>
              <p className="text-sm text-gray-500 mt-1">Live location & updates</p>
            </div>
            <div className="flex items-center gap-3">
              <ChildSelect
                children={childrenData?.children ?? []}
                value={studentId}
                onChange={setStudentId}
              />
              <button
                onClick={handleRefresh}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Error state */}
        {error && (
          <div className="mb-6 bg-white rounded-lg border border-gray-200">
            <ErrorState
              title="Could not load the bus location"
              description={busData ? 'Showing the last known position. Check your connection and try again.' : 'Please check your connection and try again.'}
              onRetry={handleRefresh}
            />
          </div>
        )}

        {/* Student selection */}
        {!studentId && (
          <div className="bg-white rounded-lg shadow p-6 border border-gray-200 text-center">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No child found</h3>
            <p className="text-gray-500">No child is linked to your account yet.</p>
          </div>
        )}

        {/* Loading state */}
        {isLoading && !busData && (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}

        {/* Bus not started */}
        {busData && busData.status === 'not_started' && (
          <div className="bg-white rounded-lg shadow p-8 text-center border border-gray-200">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">Bus Not Started</h3>
            <p className="text-gray-600 mb-2">{busData.message}</p>
            {busData.route && (
              <p className="text-sm text-gray-500">Route: {busData.route}</p>
            )}
            {busData.stop && (
              <p className="text-sm text-gray-500">Your Stop: {busData.stop}</p>
            )}
          </div>
        )}

        {/* Bus in progress - Main tracking UI */}
        {busData && busData.status === 'in_progress' && busData.trip && busData.current_location && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content - Map and Status */}
            <div className="lg:col-span-2 space-y-6">
              {/* Status Card */}
              <BMADBusStatusCard
                data={{
                  status: 'in_progress',
                  busNumber: busData.trip.vehicle_number || 'N/A',
                  routeName: busData.trip.route_name,
                  eta: formatETARange(busData.student_stop?.eta_minutes),
                  currentStop: busData.student_stop?.name,
                  totalStops: routeStops.length,
                  completedStops: routeStops.filter(s => s.status === 'completed').length,
                  boardingStatus: 'not_boarded',
                  lastUpdate: busData.current_location.last_update || new Date().toISOString(),
                }}
              />

              {/* Map */}
              {busData.current_location.latitude && busData.current_location.longitude && (
                <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                  <div className="h-96 relative">
                    <LiveBusTrackerMap
                      busLocation={{
                        latitude: busData.current_location.latitude,
                        longitude: busData.current_location.longitude,
                        lastUpdate: busData.current_location.last_update || new Date().toISOString(),
                      }}
                      stops={(busData.route_stops ?? [])
                        .filter(s => s.latitude !== null && s.longitude !== null)
                        .map(s => ({
                          id: s.id,
                          name: s.name,
                          latitude: s.latitude as number,
                          longitude: s.longitude as number,
                          sequence: s.sequence,
                          status: s.status,
                          isStudentStop: s.is_student_stop,
                          etaRange: s.is_student_stop
                            ? formatETARange(busData.student_stop?.eta_minutes)
                            : undefined,
                        }))}
                      studentStop={
                        busData.student_stop?.latitude && busData.student_stop?.longitude
                          ? {
                              id: 'student-stop',
                              name: busData.student_stop.name,
                              latitude: busData.student_stop.latitude,
                              longitude: busData.student_stop.longitude,
                              sequence: 0,
                              status: 'current',
                              isStudentStop: true,
                            }
                          : undefined
                      }
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar - Route Progress and Driver Info */}
            <div className="space-y-6">
              {/* Route Progress */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <BusRouteProgress
                  stops={routeStops}
                  currentStopIndex={routeStops.findIndex(s => s.status === 'current')}
                />
              </div>

              {/* Driver Contact */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Driver Contact</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{busData.trip.driver_name}</p>
                      <p className="text-sm text-gray-500">Driver</p>
                    </div>
                  </div>
                  <button
                    onClick={handleCallDriver}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span className="text-sm font-medium">Call Driver</span>
                  </button>
                </div>
              </div>

              {/* Auto-refresh toggle */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-blue-900">
                    Auto-refresh every 30 seconds
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </ParentLayout>
  )
}
