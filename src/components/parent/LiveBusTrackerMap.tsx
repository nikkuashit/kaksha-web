/**
 * LiveBusTrackerMap - Real-time bus tracking with map
 * BMAD UX: Live map with bus icon, smooth movement
 */

import { intlLocale } from '@/lib/locale'
import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Bus, MapPin, Navigation } from 'lucide-react'

// Fix Leaflet default icon issue with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// Custom bus icon
const createBusIcon = () => {
  return L.divIcon({
    html: `
      <div style="
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(34, 197, 94, 0.4);
        border: 3px solid white;
        animation: pulse 2s infinite;
      ">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
          <path d="M3 6v13h18V6H3z"/>
          <path d="M5 9h14"/>
          <path d="M7 19v2"/>
          <path d="M17 19v2"/>
        </svg>
      </div>
      <style>
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      </style>
    `,
    className: 'bus-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  })
}

// Custom stop icon
const createStopIcon = (isStudentStop: boolean = false) => {
  return L.divIcon({
    html: `
      <div style="
        width: 24px;
        height: 24px;
        background: ${isStudentStop ? '#3b82f6' : '#6b7280'};
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
      ">
      </div>
    `,
    className: 'stop-marker',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

export interface BusLocation {
  latitude: number
  longitude: number
  lastUpdate: string
  speed?: number
  heading?: number
}

export interface BusStop {
  id: string
  name: string
  latitude: number
  longitude: number
  sequence: number
  status: 'pending' | 'current' | 'completed'
  isStudentStop?: boolean
  etaRange?: string
}

export interface LiveBusTrackerMapProps {
  busLocation: BusLocation
  stops: BusStop[]
  routePath?: [number, number][] // Optional route polyline
  studentStop?: BusStop
  className?: string
  onMarkerClick?: (stopId: string) => void
}

// Component to recenter map when bus location changes
function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, map.getZoom())
  }, [center, map])

  return null
}

export function LiveBusTrackerMap({
  busLocation,
  stops,
  routePath,
  studentStop,
  className,
  onMarkerClick,
}: LiveBusTrackerMapProps) {
  const [map, setMap] = useState<L.Map | null>(null)

  const busPosition: [number, number] = [busLocation.latitude, busLocation.longitude]
  const studentPosition: [number, number] | null = studentStop
    ? [studentStop.latitude, studentStop.longitude]
    : null

  // Calculate map bounds to fit all markers
  useEffect(() => {
    if (!map) return

    const bounds = L.latLngBounds([])
    bounds.extend(busPosition)
    stops.forEach(stop => {
      bounds.extend([stop.latitude, stop.longitude])
    })

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [map, busPosition, stops])

  return (
    <div className={className}>
      <MapContainer
        center={busPosition}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full rounded-lg"
        ref={setMap}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter center={busPosition} />

        {/* Bus Marker */}
        <Marker position={busPosition} icon={createBusIcon()}>
          <Popup>
            <div className="p-2">
              <div className="flex items-center gap-2 mb-1">
                <Bus className="w-4 h-4 text-green-600" />
                <span className="font-semibold">School Bus</span>
              </div>
              <p className="text-xs text-gray-600">
                Last updated: {new Date(busLocation.lastUpdate).toLocaleTimeString(intlLocale())}
              </p>
              {busLocation.speed && (
                <p className="text-xs text-gray-600">Speed: {busLocation.speed.toFixed(1)} km/h</p>
              )}
            </div>
          </Popup>
        </Marker>

        {/* Route Polyline */}
        {routePath && routePath.length > 0 && (
          <Polyline
            positions={routePath}
            pathOptions={{ color: '#22c55e', weight: 4, opacity: 0.6 }}
          />
        )}

        {/* Stop Markers */}
        {stops.map(stop => (
          <Marker
            key={stop.id}
            position={[stop.latitude, stop.longitude]}
            icon={createStopIcon(stop.isStudentStop)}
            eventHandlers={{
              click: () => onMarkerClick?.(stop.id),
            }}
          >
            <Popup>
              <div className="p-2">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="font-semibold">{stop.name}</span>
                </div>
                {stop.isStudentStop && (
                  <p className="text-xs text-blue-600 font-medium mb-1">Your Stop</p>
                )}
                <p className="text-xs text-gray-600">Stop #{stop.sequence}</p>
                {stop.etaRange && stop.status === 'pending' && (
                  <p className="text-xs text-gray-600">ETA: {stop.etaRange}</p>
                )}
                {stop.status === 'completed' && (
                  <p className="text-xs text-green-600 font-medium">Completed</p>
                )}
                {stop.status === 'current' && (
                  <p className="text-xs text-blue-600 font-medium">Current Stop</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Line from bus to student stop */}
        {studentPosition && (
          <Polyline
            positions={[busPosition, studentPosition]}
            pathOptions={{
              color: '#3b82f6',
              weight: 2,
              opacity: 0.6,
              dashArray: '10, 10',
            }}
          />
        )}
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 z-[1000]">
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
            <span>Bus Location</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full border border-white"></div>
            <span>Your Stop</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gray-500 rounded-full border border-white"></div>
            <span>Other Stops</span>
          </div>
        </div>
      </div>
    </div>
  )
}
