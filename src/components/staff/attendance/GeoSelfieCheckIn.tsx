/**
 * GeoSelfieCheckIn - Staff attendance check-in/check-out with selfie and geolocation
 *
 * Features:
 * - Camera capture with face outline guide
 * - Geolocation verification (within school geo-fence)
 * - Dynamic geofence fetching from API
 * - Check-in and check-out flows
 * - Offline capability with sync
 * - Visual confirmation and timestamps
 */

import { intlLocale } from '@/lib/locale'
import { useState, useRef, useCallback, useEffect } from 'react'
import {
  Camera,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  LogIn,
  LogOut,
  AlertTriangle,
  Smile,
  WifiOff,
  Loader2,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { transportService } from '../../../services/api/transportApi'

export type CheckInStatus = 'not_checked_in' | 'checked_in' | 'checked_out'

export interface CheckInRecord {
  id?: string
  checkInTime: string
  checkInPhoto?: string
  checkInLocation?: { lat: number; lng: number }
  checkOutTime?: string
  checkOutPhoto?: string
  checkOutLocation?: { lat: number; lng: number }
  hoursWorked?: string
  status: CheckInStatus
  syncStatus: 'synced' | 'pending' | 'error'
}

export interface GeoSelfieCheckInProps {
  onCheckIn?: (data: {
    photo: string
    location: { lat: number; lng: number }
    timestamp: string
  }) => Promise<void>
  onCheckOut?: (data: {
    photo: string
    location: { lat: number; lng: number }
    timestamp: string
  }) => Promise<void>
  todayRecord?: CheckInRecord | null
  schoolLocation?: { lat: number; lng: number; radiusMeters: number }
  className?: string
  compact?: boolean
}

// Default school location (fallback if API fails)
const DEFAULT_SCHOOL_LOCATION = {
  lat: 22.0158,
  lng: 82.5951,
  radiusMeters: 500, // 500m geo-fence
}

function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3 // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lng2 - lng1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

function formatTime(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleTimeString(intlLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function calculateHoursWorked(checkIn: string, checkOut: string): string {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  const diffMs = end.getTime() - start.getTime()
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}h ${minutes}m`
}

export function GeoSelfieCheckIn({
  onCheckIn,
  onCheckOut,
  todayRecord,
  schoolLocation: schoolLocationProp,
  className,
  compact = false,
}: GeoSelfieCheckInProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [isCapturing, setIsCapturing] = useState(false)
  const [captureMode, setCaptureMode] = useState<'check_in' | 'check_out' | null>(null)
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null)
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'outside'>('idle')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  // Dynamic geofence state
  const [schoolLocation, setSchoolLocation] = useState<{ lat: number; lng: number; radiusMeters: number }>(
    schoolLocationProp || DEFAULT_SCHOOL_LOCATION
  )
  const [isLoadingGeofence, setIsLoadingGeofence] = useState(!schoolLocationProp)
  const [geofenceError, setGeofenceError] = useState<string | null>(null)

  // Fetch primary attendance location from API on mount
  useEffect(() => {
    // Skip if school location is provided as prop
    if (schoolLocationProp) {
      setSchoolLocation(schoolLocationProp)
      setIsLoadingGeofence(false)
      return
    }

    async function fetchPrimaryLocation() {
      try {
        setIsLoadingGeofence(true)
        setGeofenceError(null)
        const location = await transportService.getPrimaryAttendanceLocation()
        if (!location) {
          setGeofenceError('Using default location - no school location configured')
          setSchoolLocation(DEFAULT_SCHOOL_LOCATION)
          return
        }
        setSchoolLocation({
          lat: typeof location.latitude === 'string' ? parseFloat(location.latitude) : location.latitude,
          lng: typeof location.longitude === 'string' ? parseFloat(location.longitude) : location.longitude,
          radiusMeters: location.radius_meters,
        })
      } catch (err) {
        console.error('Error fetching primary attendance location:', err)
        setGeofenceError('Using default location - could not fetch configured location')
        // Fall back to default location
        setSchoolLocation(DEFAULT_SCHOOL_LOCATION)
      } finally {
        setIsLoadingGeofence(false)
      }
    }

    fetchPrimaryLocation()
  }, [schoolLocationProp])

  // Track online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Get current location
  const getLocation = useCallback(() => {
    setLocationStatus('loading')

    if (!navigator.geolocation) {
      setLocationStatus('error')
      setError('Geolocation is not supported')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        const distance = calculateDistance(
          latitude,
          longitude,
          schoolLocation.lat,
          schoolLocation.lng
        )

        setCurrentLocation({ lat: latitude, lng: longitude })

        if (distance <= schoolLocation.radiusMeters) {
          setLocationStatus('success')
        } else {
          setLocationStatus('outside')
          setError(`You are ${Math.round(distance)}m away from school. Please check in from within ${schoolLocation.radiusMeters}m.`)
        }
      },
      (err) => {
        setLocationStatus('error')
        setError('Unable to get location. Please enable location services.')
        console.error('Geolocation error:', err)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }, [schoolLocation])

  // Start camera
  const startCamera = useCallback(async (mode: 'check_in' | 'check_out') => {
    setCaptureMode(mode)
    setIsCapturing(true)
    setCapturedPhoto(null)
    setError(null)
    getLocation()

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch (err) {
      setError('Unable to access camera. Please grant camera permission.')
      setIsCapturing(false)
      console.error('Camera error:', err)
    }
  }, [getLocation])

  // Stop camera
  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
    setIsCapturing(false)
    setCaptureMode(null)
    setCapturedPhoto(null)
    setCurrentLocation(null)
    setLocationStatus('idle')
  }, [])

  // Capture photo
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    if (!ctx) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Flip horizontally for selfie mode
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0)

    const photoDataUrl = canvas.toDataURL('image/jpeg', 0.8)
    setCapturedPhoto(photoDataUrl)

    // Stop video stream
    const stream = video.srcObject as MediaStream
    stream.getTracks().forEach((track) => track.stop())
  }, [])

  // Submit check-in/check-out
  const handleSubmit = useCallback(async () => {
    if (!capturedPhoto || !currentLocation || locationStatus !== 'success') return

    setIsSubmitting(true)
    setError(null)

    const timestamp = new Date().toISOString()
    const data = {
      photo: capturedPhoto,
      location: currentLocation,
      timestamp,
    }

    try {
      if (captureMode === 'check_in' && onCheckIn) {
        await onCheckIn(data)
      } else if (captureMode === 'check_out' && onCheckOut) {
        await onCheckOut(data)
      }
      stopCamera()
    } catch (err) {
      setError('Failed to save. Please try again.')
      console.error('Submit error:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [capturedPhoto, currentLocation, locationStatus, captureMode, onCheckIn, onCheckOut, stopCamera])

  // Retake photo
  const retakePhoto = useCallback(async () => {
    setCapturedPhoto(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch (err) {
      setError('Unable to access camera')
    }
  }, [])

  const status = todayRecord?.status || 'not_checked_in'

  // Compact card view for dashboard
  if (compact) {
    return (
      <div className={cn('bg-white rounded-lg border border-border', className)}>
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-foreground">Today's Attendance</h2>
          </div>
          <div className="flex items-center gap-2">
            {geofenceError && (
              <div className="flex items-center gap-1 text-amber-600 text-xs" title={geofenceError}>
                <AlertTriangle className="w-3 h-3" />
              </div>
            )}
            {!isOnline && (
              <div className="flex items-center gap-1 text-amber-600 text-sm">
                <WifiOff className="w-4 h-4" />
                <span>Offline</span>
              </div>
            )}
          </div>
        </div>
        <div className="p-5">
          {/* Loading state while fetching geofence */}
          {isLoadingGeofence && (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 mx-auto mb-3 text-muted-foreground animate-spin" />
              <p className="text-muted-foreground">Loading attendance settings...</p>
            </div>
          )}

          {!isLoadingGeofence && status === 'not_checked_in' && (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gray-100 flex items-center justify-center">
                <LogIn className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-muted-foreground mb-4">Not checked in yet</p>
              <button
                onClick={() => startCamera('check_in')}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Check In with Selfie
              </button>
            </div>
          )}

          {!isLoadingGeofence && status === 'checked_in' && todayRecord && (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <p className="font-medium text-foreground mb-1">
                Checked in at {formatTime(todayRecord.checkInTime)}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                <MapPin className="w-3 h-3 inline mr-1" />
                Location verified
              </p>
              <button
                onClick={() => startCamera('check_out')}
                className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-5 h-5" />
                Check Out
              </button>
            </div>
          )}

          {!isLoadingGeofence && status === 'checked_out' && todayRecord && (
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-blue-100 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-blue-600" />
              </div>
              <p className="font-medium text-foreground mb-1">
                Today's attendance complete
              </p>
              <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-muted-foreground">Check In</p>
                  <p className="font-medium">{formatTime(todayRecord.checkInTime)}</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-muted-foreground">Check Out</p>
                  <p className="font-medium">
                    {todayRecord.checkOutTime
                      ? formatTime(todayRecord.checkOutTime)
                      : '-'}
                  </p>
                </div>
              </div>
              {todayRecord.checkOutTime && (
                <div className="mt-4 p-3 bg-emerald-50 rounded-lg">
                  <p className="text-sm text-emerald-700">
                    Hours Worked:{' '}
                    <span className="font-semibold">
                      {calculateHoursWorked(
                        todayRecord.checkInTime,
                        todayRecord.checkOutTime
                      )}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Camera Modal */}
        {isCapturing && (
          <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-black/50">
              <h3 className="text-white font-medium">
                {captureMode === 'check_in' ? 'Check In' : 'Check Out'}
              </h3>
              <button
                onClick={stopCamera}
                className="text-white p-2 hover:bg-white/10 rounded-full"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Camera/Photo View */}
            <div className="flex-1 flex flex-col items-center justify-center p-4">
              <div className="relative max-w-md w-full aspect-[3/4] bg-black rounded-2xl overflow-hidden">
                {!capturedPhoto ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover transform scale-x-[-1]"
                    />
                    {/* Face outline guide */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-48 h-64 border-4 border-dashed border-white/50 rounded-full" />
                    </div>
                    {/* Instruction */}
                    <div className="absolute bottom-4 left-0 right-0 text-center">
                      <div className="inline-flex items-center gap-2 bg-black/50 px-4 py-2 rounded-full text-white">
                        <Smile className="w-5 h-5" />
                        <span>Smile and tap to capture!</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <img
                    src={capturedPhoto}
                    alt="Captured selfie"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Location Status */}
            <div className="px-4 py-2">
              <div
                className={cn(
                  'flex items-center gap-2 justify-center py-2 px-4 rounded-lg text-sm',
                  locationStatus === 'loading' && 'bg-blue-900/50 text-blue-300',
                  locationStatus === 'success' && 'bg-green-900/50 text-green-300',
                  locationStatus === 'error' && 'bg-red-900/50 text-red-300',
                  locationStatus === 'outside' && 'bg-amber-900/50 text-amber-300',
                  locationStatus === 'idle' && 'bg-gray-900/50 text-gray-300'
                )}
              >
                {locationStatus === 'loading' && (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Getting location...</span>
                  </>
                )}
                {locationStatus === 'success' && (
                  <>
                    <MapPin className="w-4 h-4" />
                    <span>Location verified - within school area</span>
                  </>
                )}
                {locationStatus === 'error' && (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    <span>Location unavailable</span>
                  </>
                )}
                {locationStatus === 'outside' && (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    <span>Outside school boundary</span>
                  </>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="px-4">
                <div className="bg-red-900/50 text-red-300 px-4 py-2 rounded-lg text-sm text-center">
                  {error}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="p-4 bg-black/50">
              {!capturedPhoto ? (
                <button
                  onClick={capturePhoto}
                  disabled={locationStatus !== 'success'}
                  className={cn(
                    'w-full py-4 rounded-full font-medium transition-colors flex items-center justify-center gap-2',
                    locationStatus === 'success'
                      ? 'bg-white text-black hover:bg-gray-200'
                      : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  )}
                >
                  <Camera className="w-5 h-5" />
                  Capture Photo
                </button>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={retakePhoto}
                    disabled={isSubmitting}
                    className="flex-1 py-4 rounded-full bg-gray-700 text-white hover:bg-gray-600 font-medium transition-colors"
                  >
                    Retake
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting || locationStatus !== 'success'}
                    className={cn(
                      'flex-1 py-4 rounded-full font-medium transition-colors flex items-center justify-center gap-2',
                      captureMode === 'check_in'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-amber-600 text-white hover:bg-amber-700',
                      isSubmitting && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        {captureMode === 'check_in' ? 'Check In' : 'Check Out'}
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Full-page view (can be used standalone)
  return (
    <div className={cn('space-y-6', className)}>
      {/* Geofence error banner */}
      {geofenceError && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-2 text-amber-800 text-sm">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{geofenceError}</span>
        </div>
      )}

      {/* Status Card */}
      <div className="bg-white rounded-xl border border-border p-6">
        {/* Loading state */}
        {isLoadingGeofence ? (
          <div className="text-center py-8">
            <Loader2 className="w-10 h-10 mx-auto mb-3 text-muted-foreground animate-spin" />
            <p className="text-muted-foreground">Loading attendance settings...</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div
                className={cn(
                  'w-12 h-12 rounded-full flex items-center justify-center',
                  status === 'not_checked_in' && 'bg-gray-100',
                  status === 'checked_in' && 'bg-green-100',
                  status === 'checked_out' && 'bg-blue-100'
                )}
              >
                {status === 'not_checked_in' && <LogIn className="w-6 h-6 text-gray-500" />}
                {status === 'checked_in' && <CheckCircle2 className="w-6 h-6 text-green-600" />}
                {status === 'checked_out' && <CheckCircle2 className="w-6 h-6 text-blue-600" />}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {status === 'not_checked_in' && 'Not Checked In'}
                  {status === 'checked_in' && 'Checked In'}
                  {status === 'checked_out' && 'Day Complete'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {new Date().toLocaleDateString(intlLocale(), {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </p>
              </div>
            </div>

            {status === 'not_checked_in' && (
              <button
                onClick={() => startCamera('check_in')}
                className="w-full py-4 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Check In with Selfie
              </button>
            )}

            {status === 'checked_in' && todayRecord && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <Clock className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      Checked in at {formatTime(todayRecord.checkInTime)}
                    </p>
                    <p className="text-xs text-green-600">
                      <MapPin className="w-3 h-3 inline mr-1" />
                      Location verified
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => startCamera('check_out')}
                  className="w-full py-4 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut className="w-5 h-5" />
                  Check Out
                </button>
              </div>
            )}

            {status === 'checked_out' && todayRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Check In</p>
                <p className="font-semibold text-foreground">
                  {formatTime(todayRecord.checkInTime)}
                </p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Check Out</p>
                <p className="font-semibold text-foreground">
                  {todayRecord.checkOutTime
                    ? formatTime(todayRecord.checkOutTime)
                    : '-'}
                </p>
              </div>
            </div>
            {todayRecord.checkOutTime && (
              <div className="p-4 bg-emerald-50 rounded-lg text-center">
                <p className="text-emerald-700 font-medium">
                  Hours Worked:{' '}
                  <span className="text-xl">
                    {calculateHoursWorked(
                      todayRecord.checkInTime,
                      todayRecord.checkOutTime
                    )}
                  </span>
                </p>
              </div>
            )}
          </div>
        )}
          </>
        )}
      </div>

      {/* Camera Modal - same as compact */}
      {isCapturing && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
          {/* Same camera modal content as compact view */}
          <div className="flex items-center justify-between p-4 bg-black/50">
            <h3 className="text-white font-medium">
              {captureMode === 'check_in' ? 'Check In' : 'Check Out'}
            </h3>
            <button
              onClick={stopCamera}
              className="text-white p-2 hover:bg-white/10 rounded-full"
            >
              <XCircle className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-4">
            <div className="relative max-w-md w-full aspect-[3/4] bg-black rounded-2xl overflow-hidden">
              {!capturedPhoto ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform scale-x-[-1]"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-64 border-4 border-dashed border-white/50 rounded-full" />
                  </div>
                  <div className="absolute bottom-4 left-0 right-0 text-center">
                    <div className="inline-flex items-center gap-2 bg-black/50 px-4 py-2 rounded-full text-white">
                      <Smile className="w-5 h-5" />
                      <span>Smile and tap to capture!</span>
                    </div>
                  </div>
                </>
              ) : (
                <img
                  src={capturedPhoto}
                  alt="Captured selfie"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="px-4 py-2">
            <div
              className={cn(
                'flex items-center gap-2 justify-center py-2 px-4 rounded-lg text-sm',
                locationStatus === 'loading' && 'bg-blue-900/50 text-blue-300',
                locationStatus === 'success' && 'bg-green-900/50 text-green-300',
                locationStatus === 'error' && 'bg-red-900/50 text-red-300',
                locationStatus === 'outside' && 'bg-amber-900/50 text-amber-300',
                locationStatus === 'idle' && 'bg-gray-900/50 text-gray-300'
              )}
            >
              {locationStatus === 'loading' && (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Getting location...</span>
                </>
              )}
              {locationStatus === 'success' && (
                <>
                  <MapPin className="w-4 h-4" />
                  <span>Location verified - within school area</span>
                </>
              )}
              {locationStatus === 'error' && (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>Location unavailable</span>
                </>
              )}
              {locationStatus === 'outside' && (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>Outside school boundary</span>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="px-4">
              <div className="bg-red-900/50 text-red-300 px-4 py-2 rounded-lg text-sm text-center">
                {error}
              </div>
            </div>
          )}

          <div className="p-4 bg-black/50">
            {!capturedPhoto ? (
              <button
                onClick={capturePhoto}
                disabled={locationStatus !== 'success'}
                className={cn(
                  'w-full py-4 rounded-full font-medium transition-colors flex items-center justify-center gap-2',
                  locationStatus === 'success'
                    ? 'bg-white text-black hover:bg-gray-200'
                    : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                )}
              >
                <Camera className="w-5 h-5" />
                Capture Photo
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={retakePhoto}
                  disabled={isSubmitting}
                  className="flex-1 py-4 rounded-full bg-gray-700 text-white hover:bg-gray-600 font-medium transition-colors"
                >
                  Retake
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || locationStatus !== 'success'}
                  className={cn(
                    'flex-1 py-4 rounded-full font-medium transition-colors flex items-center justify-center gap-2',
                    captureMode === 'check_in'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-600 text-white hover:bg-amber-700',
                    isSubmitting && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      {captureMode === 'check_in' ? 'Check In' : 'Check Out'}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
