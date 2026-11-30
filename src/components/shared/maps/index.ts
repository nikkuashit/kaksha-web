import { lazyComponent } from '@/lib/lazyComponent'

// Leaflet is heavy: load it only when a map is actually rendered.
export const MapView = lazyComponent<React.ComponentProps<typeof import('./MapView').MapView>>(
  () => import('./MapView').then((m) => ({ default: m.MapView })),
)
export const LocationPicker = lazyComponent<React.ComponentProps<typeof import('./MapView').LocationPicker>>(
  () => import('./MapView').then((m) => ({ default: m.LocationPicker })),
)
export type { MapMarker, MapCircle, MapPolyline } from './MapView'
