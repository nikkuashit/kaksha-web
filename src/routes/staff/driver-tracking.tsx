/**
 * Driver Bus Tracking Interface
 * Allows drivers to start/stop trips and update location
 * Shows next stops and route information
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Play, Square, MapPin, Navigation, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'
import { StaffLayout } from '../../components/layouts/StaffLayout'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export const Route = createFileRoute('/staff/driver-tracking')({
  component: DriverTracking,
})

interface Trip {
  id: string
  route: string
  route_name: string
  date: string
  trip_type: 'pickup' | 'drop'
  status: 'scheduled' | 'in_progress' | 'completed'
  vehicle: string
  vehicle_number: string
  driver: string
  driver_name: string
  start_time: string | null
  end_time: string | null
}

interface RouteStop {
  id: string
  name: string
  sequence: number
  latitude: number | null
  longitude: number | null
  pickup_time: string | null
  drop_time: string | null
}

function DriverTracking() {
  const [myTrips, setMyTrips] = useState<Trip[]>([])
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null)
  const [routeStops, setRouteStops] = useState<RouteStop[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTracking, setIsTracking] = useState(false)
  const [watchId, setWatchId] = useState<number | null>(null)

  // Fetch driver's trips
  const fetchMyTrips = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transport/trips/my_trips/`)
      const data = response.data
      setMyTrips(data)

      // Set active trip if any
      const inProgress = data.find((t: Trip) => t.status === 'in_progress')
      if (inProgress) {
        setActiveTrip(inProgress)
        loadRouteStops(inProgress.route)
      }
    } catch (err) {
      console.error('Failed to fetch trips:', err)
      setError('Failed to load trips. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Load route stops
  const loadRouteStops = async (routeId: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/transport/route-stops/`, {
        params: { route: routeId },
      })
      const data = response.data
      const stops = Array.isArray(data) ? data : (data.results || [])
      setRouteStops(stops)
    } catch (err) {
      console.error('Failed to fetch route stops:', err)
    }
  }

  useEffect(() => {
    fetchMyTrips()
  }, [])

  // Start trip
  const handleStartTrip = async (trip: Trip) => {
    try {
      // Get current location
      const position = await getCurrentPosition()

      const response = await axios.post(`${API_BASE_URL}/transport/trips/${trip.id}/start_trip/`, {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        speed: position.coords.speed,
        heading: position.coords.heading,
      })

      const data = response.data
      toast.success('Trip started successfully')
      setActiveTrip(data.trip)
      loadRouteStops(data.trip.route)
      startLocationTracking(data.trip.id)
    } catch (err: any) {
      console.error('Failed to start trip:', err)
      toast.error(err.message || 'Failed to start trip')
    }
  }

  // End trip
  const handleEndTrip = async () => {
    if (!activeTrip) return

    try {
      await axios.post(`${API_BASE_URL}/transport/trips/${activeTrip.id}/end_trip/`, {})

      toast.success('Trip ended successfully')
      stopLocationTracking()
      setActiveTrip(null)
      setRouteStops([])
      fetchMyTrips()
    } catch (err: any) {
      console.error('Failed to end trip:', err)
      toast.error(err.message || 'Failed to end trip')
    }
  }

  // Mark stop as reached
  const handleMarkStopReached = async (stop: RouteStop) => {
    if (!activeTrip) return

    try {
      const position = await getCurrentPosition()

      await axios.post(`${API_BASE_URL}/transport/trips/${activeTrip.id}/mark_stop_reached/`, {
        route_stop_id: stop.id,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        passengers_boarded: 0, // Can be updated with actual count
        passengers_alighted: 0,
      })

      toast.success(`Stop "${stop.name}" marked as reached`)
    } catch (err: any) {
      console.error('Failed to mark stop:', err)
      toast.error(err.message || 'Failed to mark stop')
    }
  }

  // Get current position
  const getCurrentPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'))
        return
      }

      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      })
    })
  }

  // Start location tracking
  const startLocationTracking = (tripId: string) => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported')
      return
    }

    setIsTracking(true)

    const id = navigator.geolocation.watchPosition(
      async (position) => {
        try {
          await axios.post(`${API_BASE_URL}/transport/trips/${tripId}/update_location/`, {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            speed: position.coords.speed,
            heading: position.coords.heading,
            accuracy: position.coords.accuracy,
          })
        } catch (err) {
          console.error('Failed to update location:', err)
        }
      },
      (err) => {
        console.error('Geolocation error:', err)
        toast.error('Failed to track location')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    )

    setWatchId(id)
  }

  // Stop location tracking
  const stopLocationTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId)
      setWatchId(null)
    }
    setIsTracking(false)
  }

  // Format time
  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return 'N/A'
    const date = new Date(timestamp)
    return date.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <StaffLayout>
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Driver Tracking</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your trips and track location</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error state */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-800 border border-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Active trip */}
        {activeTrip ? (
          <div className="space-y-6">
            {/* Trip header */}
            <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold">{activeTrip.route_name}</h2>
                  <p className="text-green-100">{activeTrip.vehicle_number}</p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-green-500 rounded-full">
                  <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                  <span className="font-semibold">Active</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4" />
                <span>Started at {formatTime(activeTrip.start_time)}</span>
              </div>
            </div>

            {/* Tracking status */}
            <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MapPin className={`h-5 w-5 ${isTracking ? 'text-green-600' : 'text-gray-400'}`} />
                  <div>
                    <p className="font-medium text-gray-900">Location Tracking</p>
                    <p className="text-sm text-gray-500">
                      {isTracking ? 'Location is being tracked automatically' : 'Location tracking is off'}
                    </p>
                  </div>
                </div>
                {isTracking && (
                  <div className="flex items-center gap-2 text-green-600">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium">Live</span>
                  </div>
                )}
              </div>
            </div>

            {/* Route stops */}
            {routeStops.length > 0 && (
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Navigation className="h-5 w-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Route Stops</h3>
                </div>
                <div className="space-y-3">
                  {routeStops.map((stop) => (
                    <div key={stop.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div>
                        <p className="font-medium text-gray-900">{stop.name}</p>
                        <p className="text-sm text-gray-500">Stop #{stop.sequence}</p>
                      </div>
                      <button
                        onClick={() => handleMarkStopReached(stop)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Mark Reached
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* End trip button */}
            <button
              onClick={handleEndTrip}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
            >
              <Square className="h-5 w-5" />
              End Trip
            </button>
          </div>
        ) : (
          /* Scheduled trips */
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Scheduled Trips</h2>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Loading trips...</p>
              </div>
            ) : myTrips.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center border border-gray-200">
                <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Trips Scheduled</h3>
                <p className="text-gray-500">You have no trips scheduled for today.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {myTrips.map((trip) => (
                  <div key={trip.id} className="bg-white rounded-lg shadow border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{trip.route_name}</h3>
                        <p className="text-sm text-gray-500">
                          {trip.vehicle_number} • {trip.trip_type === 'pickup' ? 'Pickup Route' : 'Drop Route'}
                        </p>
                      </div>
                      <div className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
                        {trip.status}
                      </div>
                    </div>

                    {trip.status === 'scheduled' && (
                      <button
                        onClick={() => handleStartTrip(trip)}
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
                      >
                        <Play className="h-5 w-5" />
                        Start Trip
                      </button>
                    )}

                    {trip.status === 'completed' && (
                      <div className="text-center text-sm text-gray-500">
                        Completed at {formatTime(trip.end_time)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Info message */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Location Tracking</p>
              <p>When you start a trip, your location will be tracked automatically and sent to the server every few seconds. Make sure location services are enabled on your device.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    </StaffLayout>
  )
}
