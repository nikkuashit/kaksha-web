/**
 * TypeScript types for Transport system
 * Includes: Vehicles, Drivers, Routes, Bus Stops, Geofence, Trips
 */

// =============================================================================
// ENUMS / UNION TYPES
// =============================================================================

export type VehicleType = 'bus' | 'mini_bus' | 'van' | 'car' | 'other'
export type VehicleStatus = 'active' | 'under_maintenance' | 'out_of_service' | 'retired'
export type DriverRole = 'driver' | 'helper'
export type BusStopType = 'pickup' | 'drop' | 'both'
export type RouteType = 'morning' | 'afternoon' | 'both'
export type TripType = 'pickup' | 'drop'
export type TripStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
export type BoardingStatus = 'boarded' | 'alighted' | 'absent' | 'not_required'

// =============================================================================
// ATTENDANCE LOCATION (GEOFENCE)
// =============================================================================

export interface AttendanceLocation {
  id: string
  name: string
  description: string
  latitude: number
  longitude: number
  radius_meters: number
  is_primary: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AttendanceLocationCreate {
  name: string
  description?: string
  latitude: number
  longitude: number
  radius_meters: number
  is_primary?: boolean
  is_active?: boolean
}

export interface AttendanceLocationUpdate extends Partial<AttendanceLocationCreate> {}

// =============================================================================
// VEHICLE
// =============================================================================

export interface Vehicle {
  id: string
  vehicle_number: string
  vehicle_type: VehicleType
  make: string | null
  model: string | null
  year_of_manufacture: number | null
  seating_capacity: number
  registration_expiry: string | null
  insurance_expiry: string | null
  fitness_expiry: string | null
  pollution_expiry: string | null
  is_gps_enabled: boolean
  gps_device_id: string | null
  status: VehicleStatus
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface VehicleListItem {
  id: string
  vehicle_number: string
  vehicle_type: VehicleType
  make: string | null
  model: string | null
  seating_capacity: number
  status: VehicleStatus
  is_active: boolean
}

export interface VehicleCreate {
  vehicle_number: string
  vehicle_type: VehicleType
  make?: string
  model?: string
  year_of_manufacture?: number
  seating_capacity: number
  registration_expiry?: string
  insurance_expiry?: string
  fitness_expiry?: string
  pollution_expiry?: string
  is_gps_enabled?: boolean
  gps_device_id?: string
  status?: VehicleStatus
  is_active?: boolean
  notes?: string
}

export interface VehicleUpdate extends Partial<VehicleCreate> {}

// =============================================================================
// DRIVER
// =============================================================================

export interface Driver {
  id: string
  first_name: string
  last_name: string
  full_name: string
  phone: string
  email: string | null
  address: string | null
  role: DriverRole
  license_number: string | null
  license_expiry: string | null
  assigned_vehicle: string | null
  assigned_vehicle_number: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DriverListItem {
  id: string
  first_name: string
  last_name: string
  full_name: string
  phone: string
  role: DriverRole
  assigned_vehicle: string | null
  assigned_vehicle_number: string | null
  is_active: boolean
}

export interface DriverCreate {
  first_name: string
  last_name: string
  phone: string
  email?: string
  address?: string
  role: DriverRole
  license_number?: string
  license_expiry?: string
  assigned_vehicle?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  is_active?: boolean
}

export interface DriverUpdate extends Partial<DriverCreate> {}

// =============================================================================
// BUS STOP
// =============================================================================

export interface BusStop {
  id: string
  name: string
  code: string | null
  address: string | null
  landmark: string | null
  latitude: number | null
  longitude: number | null
  stop_type: BusStopType
  max_students: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface BusStopListItem {
  id: string
  name: string
  code: string | null
  stop_type: BusStopType
  latitude: number | null
  longitude: number | null
  max_students: number | null
  is_active: boolean
}

export interface BusStopCreate {
  name: string
  code?: string
  address?: string
  landmark?: string
  latitude?: number
  longitude?: number
  stop_type: BusStopType
  max_students?: number
  is_active?: boolean
}

export interface BusStopUpdate extends Partial<BusStopCreate> {}

// =============================================================================
// ROUTE STOP (Junction table)
// =============================================================================

export interface RouteStop {
  id: string
  route: string
  bus_stop: string
  bus_stop_name: string
  bus_stop_code: string | null
  bus_stop_latitude: number | null
  bus_stop_longitude: number | null
  sequence: number
  pickup_time: string | null
  drop_time: string | null
  distance_from_previous: number | null
  created_at: string
  updated_at: string
}

export interface RouteStopCreate {
  route: string
  bus_stop: string
  sequence: number
  pickup_time?: string
  drop_time?: string
  distance_from_previous?: number
}

export interface RouteStopUpdate extends Partial<Omit<RouteStopCreate, 'route' | 'bus_stop'>> {}

// =============================================================================
// ROUTE
// =============================================================================

export interface Route {
  id: string
  name: string
  code: string | null
  description: string | null
  route_type: RouteType
  vehicle: string | null
  vehicle_number: string | null
  driver: string | null
  driver_name: string | null
  helper: string | null
  helper_name: string | null
  pickup_start_time: string | null
  drop_start_time: string | null
  stops: RouteStop[]
  stop_count: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface RouteListItem {
  id: string
  name: string
  code: string | null
  route_type: RouteType
  vehicle: string | null
  vehicle_number: string | null
  driver: string | null
  driver_name: string | null
  pickup_start_time: string | null
  drop_start_time: string | null
  stop_count: number
  is_active: boolean
}

export interface RouteCreate {
  name: string
  code?: string
  description?: string
  route_type: RouteType
  vehicle?: string
  driver?: string
  helper?: string
  pickup_start_time?: string
  drop_start_time?: string
  is_active?: boolean
}

export interface RouteUpdate extends Partial<RouteCreate> {}

// =============================================================================
// STUDENT STOP ASSIGNMENT
// =============================================================================

export interface StudentStopAssignment {
  id: string
  student: string
  student_name: string
  student_admission_number: string | null
  pickup_stop: string | null
  pickup_stop_name: string | null
  pickup_route: string | null
  pickup_route_name: string | null
  drop_stop: string | null
  drop_stop_name: string | null
  drop_route: string | null
  drop_route_name: string | null
  academic_year: string
  academic_year_name: string
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface StudentStopAssignmentListItem {
  id: string
  student: string
  student_name: string
  pickup_stop: string | null
  pickup_stop_name: string | null
  drop_stop: string | null
  drop_stop_name: string | null
  is_active: boolean
}

export interface StudentStopAssignmentCreate {
  student: string
  pickup_stop?: string
  pickup_route?: string
  drop_stop?: string
  drop_route?: string
  academic_year: string
  is_active?: boolean
  notes?: string
}

export interface StudentStopAssignmentUpdate extends Partial<StudentStopAssignmentCreate> {}

// =============================================================================
// TRIP
// =============================================================================

export interface TripStopLog {
  id: string
  trip: string
  route_stop: string
  stop_name: string
  stop_sequence: number
  arrival_time: string | null
  departure_time: string | null
  arrival_latitude: number | null
  arrival_longitude: number | null
  passengers_boarded: number
  passengers_alighted: number
  created_at: string
  updated_at: string
}

export interface StudentBoardingLog {
  id: string
  trip: string
  student: string
  student_name: string
  boarding_status: BoardingStatus
  boarding_stop: string | null
  stop_name: string | null
  boarding_time: string | null
  boarding_latitude: number | null
  boarding_longitude: number | null
  marked_by: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Trip {
  id: string
  route: string
  route_name: string
  date: string
  trip_type: TripType
  driver: string | null
  driver_name: string | null
  helper: string | null
  helper_name: string | null
  vehicle: string | null
  vehicle_number: string | null
  status: TripStatus
  start_time: string | null
  end_time: string | null
  start_odometer: number | null
  end_odometer: number | null
  current_latitude: number | null
  current_longitude: number | null
  last_location_update: string | null
  notes: string | null
  stop_logs: TripStopLog[]
  boarding_logs: StudentBoardingLog[]
  created_at: string
  updated_at: string
}

export interface TripListItem {
  id: string
  route: string
  route_name: string
  date: string
  trip_type: TripType
  driver: string | null
  driver_name: string | null
  vehicle: string | null
  vehicle_number: string | null
  status: TripStatus
  start_time: string | null
  end_time: string | null
}

export interface TripCreate {
  route: string
  date: string
  trip_type: TripType
  driver?: string
  helper?: string
  vehicle?: string
  status?: TripStatus
  notes?: string
}

export interface TripUpdate extends Partial<TripCreate> {
  start_time?: string
  end_time?: string
  start_odometer?: number
  end_odometer?: number
}

export interface TripLocationUpdate {
  latitude: number
  longitude: number
}

// =============================================================================
// FILTER TYPES
// =============================================================================

export interface VehicleFilters {
  vehicle_type?: VehicleType
  status?: VehicleStatus
  is_active?: boolean
}

export interface DriverFilters {
  role?: DriverRole
  is_active?: boolean
  has_vehicle?: boolean
}

export interface BusStopFilters {
  stop_type?: BusStopType
  is_active?: boolean
}

export interface RouteFilters {
  route_type?: RouteType
  vehicle?: string
  driver?: string
  is_active?: boolean
}

export interface TripFilters {
  route?: string
  date?: string
  date_from?: string
  date_to?: string
  trip_type?: TripType
  status?: TripStatus
  driver?: string
  vehicle?: string
}

export interface StudentAssignmentFilters {
  student?: string
  pickup_stop?: string
  pickup_route?: string
  academic_year?: string
  is_active?: boolean
}
