/**
 * MapView Component
 * Reusable Leaflet map component for displaying locations, markers, circles, and polylines
 */

import { useEffect, ReactNode, useMemo } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  Polyline,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix Leaflet default marker icon issue with bundlers
// Create default icon with CDN URLs instead of bundled images
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

L.Marker.prototype.options.icon = defaultIcon

// Types
export interface MapMarker {
  id: string
  lat: number
  lng: number
  label?: string
  popup?: ReactNode
  color?: 'blue' | 'red' | 'green' | 'orange' | 'purple'
}

export interface MapCircle {
  id: string
  lat: number
  lng: number
  radius: number // in meters
  color?: string
  fillColor?: string
  fillOpacity?: number
  label?: string
}

export interface MapPolyline {
  id: string
  positions: [number, number][]
  color?: string
  weight?: number
  label?: string
}

interface MapViewProps {
  center?: [number, number]
  zoom?: number
  markers?: MapMarker[]
  circles?: MapCircle[]
  polylines?: MapPolyline[]
  height?: string
  className?: string
  onMapClick?: (lat: number, lng: number) => void
  children?: ReactNode
}

// Create colored marker icons
function createColoredIcon(color: string): L.DivIcon {
  const hueMap: Record<string, string> = {
    blue: '210',
    red: '0',
    green: '120',
    orange: '30',
    purple: '280',
  }
  const hue = hueMap[color] || '210'

  return L.divIcon({
    className: 'custom-marker',
    html: `
      <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
        <path fill="hsl(${hue}, 70%, 50%)" stroke="#333" stroke-width="1" d="M12.5 0C5.596 0 0 5.596 0 12.5c0 8.752 12.5 28.5 12.5 28.5S25 21.252 25 12.5C25 5.596 19.404 0 12.5 0z"/>
        <circle fill="white" cx="12.5" cy="12.5" r="6"/>
      </svg>
    `,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [0, -41],
  })
}

// Component to handle map clicks using useMapEvents hook
function MapClickHandler({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng)
      }
    },
  })

  return null
}

// Component to fit bounds to markers
function FitBoundsToMarkers({
  markers,
  circles,
  polylines,
}: {
  markers?: MapMarker[]
  circles?: MapCircle[]
  polylines?: MapPolyline[]
}) {
  const map = useMap()

  useEffect(() => {
    // Delay the operation to ensure map is ready
    const timeoutId = setTimeout(() => {
      try {
        const allPoints: [number, number][] = []

        markers?.forEach((m) => allPoints.push([m.lat, m.lng]))
        circles?.forEach((c) => allPoints.push([c.lat, c.lng]))
        polylines?.forEach((p) => allPoints.push(...p.positions))

        if (allPoints.length > 1) {
          const bounds = L.latLngBounds(allPoints)
          map.fitBounds(bounds, { padding: [50, 50], animate: false })
        } else if (allPoints.length === 1) {
          map.setView(allPoints[0], 15, { animate: false })
        }
      } catch (error) {
        console.warn('FitBoundsToMarkers: Error fitting bounds', error)
      }
    }, 100)

    return () => clearTimeout(timeoutId)
  }, [map, markers, circles, polylines])

  return null
}

export function MapView({
  center = [22.0158, 82.5951], // Default to Korba, India
  zoom = 14,
  markers = [],
  circles = [],
  polylines = [],
  height = '400px',
  className = '',
  onMapClick,
  children,
}: MapViewProps) {
  // Memoize icons to prevent re-creation
  const iconCache = useMemo(() => {
    const cache: Record<string, L.DivIcon> = {}
    return (color: string) => {
      if (!cache[color]) {
        cache[color] = createColoredIcon(color)
      }
      return cache[color]
    }
  }, [])

  return (
    <div className={`rounded-lg overflow-hidden border border-border ${className}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height, width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onMapClick={onMapClick} />

        {/* Auto-fit bounds if multiple markers */}
        {(markers.length > 1 || circles.length > 0 || polylines.length > 0) && (
          <FitBoundsToMarkers markers={markers} circles={circles} polylines={polylines} />
        )}

        {/* Render markers */}
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            position={[marker.lat, marker.lng]}
            icon={marker.color ? iconCache(marker.color) : defaultIcon}
          >
            {(marker.popup || marker.label) && (
              <Popup>
                {marker.popup || <span className="font-medium">{marker.label}</span>}
              </Popup>
            )}
          </Marker>
        ))}

        {/* Render circles */}
        {circles.map((circle) => (
          <Circle
            key={circle.id}
            center={[circle.lat, circle.lng]}
            radius={circle.radius}
            pathOptions={{
              color: circle.color || '#3b82f6',
              fillColor: circle.fillColor || '#3b82f6',
              fillOpacity: circle.fillOpacity ?? 0.2,
            }}
          >
            {circle.label && (
              <Popup>
                <span className="font-medium">{circle.label}</span>
              </Popup>
            )}
          </Circle>
        ))}

        {/* Render polylines */}
        {polylines.map((polyline) => (
          <Polyline
            key={polyline.id}
            positions={polyline.positions}
            pathOptions={{
              color: polyline.color || '#3b82f6',
              weight: polyline.weight || 4,
            }}
          >
            {polyline.label && (
              <Popup>
                <span className="font-medium">{polyline.label}</span>
              </Popup>
            )}
          </Polyline>
        ))}

        {children}
      </MapContainer>
    </div>
  )
}

// Export a simpler location picker component
interface LocationPickerProps {
  value?: { lat: number; lng: number }
  onChange: (location: { lat: number; lng: number }) => void
  height?: string
  showRadius?: boolean
  radius?: number
}

export function LocationPicker({
  value,
  onChange,
  height = '300px',
  showRadius = false,
  radius = 100,
}: LocationPickerProps) {
  // Convert to numbers to handle both string and number inputs
  const lat = value ? Number(value.lat) : undefined
  const lng = value ? Number(value.lng) : undefined

  const markers: MapMarker[] = lat !== undefined && lng !== undefined
    ? [{ id: 'selected', lat, lng, label: 'Selected Location' }]
    : []

  const circles: MapCircle[] =
    lat !== undefined && lng !== undefined && showRadius
      ? [
          {
            id: 'radius',
            lat,
            lng,
            radius,
            color: '#22c55e',
            fillColor: '#22c55e',
            fillOpacity: 0.2,
          },
        ]
      : []

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Click on the map to select a location
      </p>
      <MapView
        center={lat !== undefined && lng !== undefined ? [lat, lng] : undefined}
        zoom={value ? 16 : 14}
        markers={markers}
        circles={circles}
        height={height}
        onMapClick={(clickLat, clickLng) => onChange({ lat: clickLat, lng: clickLng })}
      />
      {lat !== undefined && lng !== undefined && (
        <div className="text-sm text-muted-foreground">
          Selected: {lat.toFixed(6)}, {lng.toFixed(6)}
        </div>
      )}
    </div>
  )
}
