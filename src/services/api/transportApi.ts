/**
 * Transport API Service
 * Handles all transport-related API calls (Vehicles, Drivers, Routes, Bus Stops, Geofence)
 */

import axios from 'axios'
import type {
  AttendanceLocation,
  AttendanceLocationCreate,
  AttendanceLocationUpdate,
  Vehicle,
  VehicleListItem,
  VehicleCreate,
  VehicleUpdate,
  VehicleFilters,
  Driver,
  DriverListItem,
  DriverCreate,
  DriverUpdate,
  DriverFilters,
  BusStop,
  BusStopListItem,
  BusStopCreate,
  BusStopUpdate,
  BusStopFilters,
  Route,
  RouteListItem,
  RouteCreate,
  RouteUpdate,
  RouteFilters,
  RouteStop,
  RouteStopCreate,
  RouteStopUpdate,
  StudentStopAssignment,
  StudentStopAssignmentListItem,
  StudentStopAssignmentCreate,
  StudentStopAssignmentUpdate,
  StudentAssignmentFilters,
  Trip,
  TripListItem,
  TripCreate,
  TripUpdate,
  TripFilters,
  TripLocationUpdate,
  TripStopLog,
  StudentBoardingLog,
} from '../../types/transport.types'
import type { PaginatedResponse } from './academicsApi'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class TransportService {
  // =============================================================================
  // ATTENDANCE LOCATIONS (GEOFENCE)
  // =============================================================================

  async getAttendanceLocations(params?: {
    is_active?: boolean
    is_primary?: boolean
  }): Promise<PaginatedResponse<AttendanceLocation>> {
    const response = await axios.get(`${API_BASE_URL}/transport/attendance-locations/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getAttendanceLocation(id: string): Promise<AttendanceLocation> {
    const response = await axios.get(`${API_BASE_URL}/transport/attendance-locations/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  /** Resolves to null when the school has not configured a primary location. */
  async getPrimaryAttendanceLocation(): Promise<AttendanceLocation | null> {
    const response = await axios.get(`${API_BASE_URL}/transport/attendance-locations/primary/`, {
      headers: getAuthHeaders(),
    })
    const data = response.data
    return data && data.id ? (data as AttendanceLocation) : null
  }

  async createAttendanceLocation(data: AttendanceLocationCreate): Promise<AttendanceLocation> {
    const response = await axios.post(`${API_BASE_URL}/transport/attendance-locations/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateAttendanceLocation(
    id: string,
    data: AttendanceLocationUpdate
  ): Promise<AttendanceLocation> {
    const response = await axios.patch(
      `${API_BASE_URL}/transport/attendance-locations/${id}/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  async deleteAttendanceLocation(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/attendance-locations/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // VEHICLES
  // =============================================================================

  async getVehicles(params?: VehicleFilters): Promise<PaginatedResponse<VehicleListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/vehicles/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getVehicle(id: string): Promise<Vehicle> {
    const response = await axios.get(`${API_BASE_URL}/transport/vehicles/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createVehicle(data: VehicleCreate): Promise<Vehicle> {
    const response = await axios.post(`${API_BASE_URL}/transport/vehicles/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateVehicle(id: string, data: VehicleUpdate): Promise<Vehicle> {
    const response = await axios.patch(`${API_BASE_URL}/transport/vehicles/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteVehicle(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/vehicles/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // DRIVERS
  // =============================================================================

  async getDrivers(params?: DriverFilters): Promise<PaginatedResponse<DriverListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/drivers/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getDriver(id: string): Promise<Driver> {
    const response = await axios.get(`${API_BASE_URL}/transport/drivers/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createDriver(data: DriverCreate): Promise<Driver> {
    const response = await axios.post(`${API_BASE_URL}/transport/drivers/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateDriver(id: string, data: DriverUpdate): Promise<Driver> {
    const response = await axios.patch(`${API_BASE_URL}/transport/drivers/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteDriver(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/drivers/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // BUS STOPS
  // =============================================================================

  async getBusStops(params?: BusStopFilters): Promise<PaginatedResponse<BusStopListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/bus-stops/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getBusStop(id: string): Promise<BusStop> {
    const response = await axios.get(`${API_BASE_URL}/transport/bus-stops/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createBusStop(data: BusStopCreate): Promise<BusStop> {
    const response = await axios.post(`${API_BASE_URL}/transport/bus-stops/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateBusStop(id: string, data: BusStopUpdate): Promise<BusStop> {
    const response = await axios.patch(`${API_BASE_URL}/transport/bus-stops/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteBusStop(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/bus-stops/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // ROUTES
  // =============================================================================

  async getRoutes(params?: RouteFilters): Promise<PaginatedResponse<RouteListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/routes/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getRoute(id: string): Promise<Route> {
    const response = await axios.get(`${API_BASE_URL}/transport/routes/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createRoute(data: RouteCreate): Promise<Route> {
    const response = await axios.post(`${API_BASE_URL}/transport/routes/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateRoute(id: string, data: RouteUpdate): Promise<Route> {
    const response = await axios.patch(`${API_BASE_URL}/transport/routes/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteRoute(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/routes/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // ROUTE STOPS
  // =============================================================================

  async getRouteStops(params?: { route?: string; bus_stop?: string }): Promise<
    PaginatedResponse<RouteStop>
  > {
    const response = await axios.get(`${API_BASE_URL}/transport/route-stops/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getRouteStop(id: string): Promise<RouteStop> {
    const response = await axios.get(`${API_BASE_URL}/transport/route-stops/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createRouteStop(data: RouteStopCreate): Promise<RouteStop> {
    const response = await axios.post(`${API_BASE_URL}/transport/route-stops/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateRouteStop(id: string, data: RouteStopUpdate): Promise<RouteStop> {
    const response = await axios.patch(`${API_BASE_URL}/transport/route-stops/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteRouteStop(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/route-stops/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // STUDENT STOP ASSIGNMENTS
  // =============================================================================

  async getStudentAssignments(
    params?: StudentAssignmentFilters
  ): Promise<PaginatedResponse<StudentStopAssignmentListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/student-assignments/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getStudentAssignment(id: string): Promise<StudentStopAssignment> {
    const response = await axios.get(`${API_BASE_URL}/transport/student-assignments/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createStudentAssignment(data: StudentStopAssignmentCreate): Promise<StudentStopAssignment> {
    const response = await axios.post(`${API_BASE_URL}/transport/student-assignments/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateStudentAssignment(
    id: string,
    data: StudentStopAssignmentUpdate
  ): Promise<StudentStopAssignment> {
    const response = await axios.patch(
      `${API_BASE_URL}/transport/student-assignments/${id}/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  async deleteStudentAssignment(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/student-assignments/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // =============================================================================
  // TRIPS
  // =============================================================================

  async getTrips(params?: TripFilters): Promise<PaginatedResponse<TripListItem>> {
    const response = await axios.get(`${API_BASE_URL}/transport/trips/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async getTrip(id: string): Promise<Trip> {
    const response = await axios.get(`${API_BASE_URL}/transport/trips/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createTrip(data: TripCreate): Promise<Trip> {
    const response = await axios.post(`${API_BASE_URL}/transport/trips/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTrip(id: string, data: TripUpdate): Promise<Trip> {
    const response = await axios.patch(`${API_BASE_URL}/transport/trips/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteTrip(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/transport/trips/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async updateTripLocation(id: string, data: TripLocationUpdate): Promise<{ status: string }> {
    const response = await axios.post(
      `${API_BASE_URL}/transport/trips/${id}/update_location/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  // =============================================================================
  // TRIP STOP LOGS
  // =============================================================================

  async getTripStopLogs(params?: { trip?: string }): Promise<PaginatedResponse<TripStopLog>> {
    const response = await axios.get(`${API_BASE_URL}/transport/trip-stop-logs/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async createTripStopLog(data: Partial<TripStopLog>): Promise<TripStopLog> {
    const response = await axios.post(`${API_BASE_URL}/transport/trip-stop-logs/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTripStopLog(id: string, data: Partial<TripStopLog>): Promise<TripStopLog> {
    const response = await axios.patch(`${API_BASE_URL}/transport/trip-stop-logs/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  // =============================================================================
  // STUDENT BOARDING LOGS
  // =============================================================================

  async getBoardingLogs(params?: {
    trip?: string
    student?: string
    boarding_status?: string
  }): Promise<PaginatedResponse<StudentBoardingLog>> {
    const response = await axios.get(`${API_BASE_URL}/transport/boarding-logs/`, {
      headers: getAuthHeaders(),
      params,
    })
    return response.data
  }

  async createBoardingLog(data: Partial<StudentBoardingLog>): Promise<StudentBoardingLog> {
    const response = await axios.post(`${API_BASE_URL}/transport/boarding-logs/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateBoardingLog(id: string, data: Partial<StudentBoardingLog>): Promise<StudentBoardingLog> {
    const response = await axios.patch(`${API_BASE_URL}/transport/boarding-logs/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }
}

export const transportService = new TransportService()
