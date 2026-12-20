/**
 * Admin Bus Tracking Dashboard
 * Real-time monitoring of all active school buses
 * Shows location, ETA, and next stops for each bus
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { RefreshCw, MapPin, Bus, Clock, AlertCircle, Navigation } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

export const Route = createFileRoute('/admin/bus-tracking')({
  component: BusTrackingDashboard,
})

interface BusLocation {
  trip_id: string
  route_name: string
  route_code: string
  vehicle_number: string
  driver_name: string
  driver_phone: string
  trip_type: 'pickup' | 'drop'
  start_time: string
  current_location: {
    latitude: number | null
    longitude: number | null
    last_update: string | null
  }
  next_stops: Array<{
    name: string
    sequence: number
    latitude: number | null
    longitude: number | null
    eta_minutes: number | null
  }>
}

interface BusTrackingData {
  active_buses: BusLocation[]
  total_count: number
  last_updated: string
}

function BusTrackingDashboard() {
  const [trackingData, setTrackingData] = useState<BusTrackingData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(30) // seconds

  // Fetch active buses
  const fetchActiveBuses = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/transport/tracking/all_active_buses/`
      )
      setTrackingData(response.data)
      setError(null)
    } catch (err) {
      console.error('Failed to fetch bus tracking data:', err)
      setError('Failed to load bus tracking data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Initial fetch
  useEffect(() => {
    fetchActiveBuses()
  }, [])

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      fetchActiveBuses()
    }, refreshInterval * 1000)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval])

  // Manual refresh
  const handleRefresh = () => {
    setIsLoading(true)
    fetchActiveBuses()
  }

  // Format time
  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return 'N/A'
    const date = new Date(timestamp)
    return date.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' })
  }

  // Format ETA
  const formatETA = (minutes: number | null) => {
    if (!minutes) return 'Calculating...'
    if (minutes < 1) return '<1 min'
    if (minutes < 60) return `${Math.round(minutes)} min`
    const hours = Math.floor(minutes / 60)
    const mins = Math.round(minutes % 60)
    return `${hours}h ${mins}m`
  }

  return (
    <AdminLayout width="wide"
      title="Bus Tracking"
      description="Real-time monitoring of all school buses"
      actions={
        <div className="flex items-center gap-3">
          {/* Auto-refresh toggle */}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            <span>Auto-refresh ({refreshInterval}s)</span>
          </label>

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      }
    >
      {/* Error state */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-800 border border-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Loading state */}
      {isLoading && !trackingData && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Loading bus tracking data...</p>
          </div>
        </div>
      )}

      {/* Summary cards */}
      {trackingData && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Bus className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Active Buses</p>
                  <p className="text-2xl font-semibold text-gray-900">{trackingData.total_count}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <MapPin className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Routes</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {new Set(trackingData.active_buses.map(b => b.route_code)).size}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Clock className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="text-lg font-semibold text-gray-900">{formatTime(trackingData.last_updated)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* No active buses */}
          {trackingData.total_count === 0 ? (
            <div className="bg-white rounded-lg shadow p-12 text-center border border-gray-200">
              <Bus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Buses</h3>
              <p className="text-gray-500">There are no buses currently in transit.</p>
            </div>
          ) : (
            /* Active buses grid */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {trackingData.active_buses.map((bus) => (
                <div key={bus.trip_id} className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                  {/* Bus header */}
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-lg">
                          <Bus className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">{bus.route_name}</h3>
                          <p className="text-sm text-blue-100">
                            {bus.vehicle_number} • {bus.trip_type === 'pickup' ? 'Pickup Route' : 'Drop Route'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1 bg-green-500 text-white text-sm font-medium rounded-full">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        Live
                      </div>
                    </div>
                  </div>

                  {/* Bus details */}
                  <div className="p-6">
                    {/* Driver info */}
                    <div className="mb-4 pb-4 border-b border-gray-200">
                      <p className="text-sm text-gray-500 mb-1">Driver</p>
                      <p className="font-medium text-gray-900">{bus.driver_name}</p>
                      <p className="text-sm text-gray-600">{bus.driver_phone}</p>
                    </div>

                    {/* Current location */}
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="h-4 w-4 text-blue-600" />
                        <p className="text-sm font-medium text-gray-900">Current Location</p>
                      </div>
                      {bus.current_location.latitude && bus.current_location.longitude ? (
                        <div className="pl-6">
                          <p className="text-sm text-gray-600 font-mono">
                            {bus.current_location.latitude.toFixed(6)}, {bus.current_location.longitude.toFixed(6)}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Updated: {formatTime(bus.current_location.last_update)}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 pl-6">Location not available</p>
                      )}
                    </div>

                    {/* Next stops */}
                    {bus.next_stops.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <Navigation className="h-4 w-4 text-purple-600" />
                          <p className="text-sm font-medium text-gray-900">Next Stops</p>
                        </div>
                        <div className="space-y-2 pl-6">
                          {bus.next_stops.map((stop, index) => (
                            <div key={index} className="flex items-center justify-between py-2 border-l-2 border-purple-300 pl-4">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{stop.name}</p>
                                <p className="text-xs text-gray-500">Stop #{stop.sequence}</p>
                              </div>
                              {stop.eta_minutes !== null && (
                                <div className="flex items-center gap-1 text-sm text-purple-600 font-medium">
                                  <Clock className="h-3 w-3" />
                                  {formatETA(stop.eta_minutes)}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Trip started */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <p className="text-xs text-gray-500">
                        Started at {formatTime(bus.start_time)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </AdminLayout>
  )
}
