/**
 * Staff My Attendance Page
 * View personal attendance history, check-in/out times, and hours worked
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  Clock,
  Calendar,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Camera,
} from 'lucide-react'
import {
  PageHeader,
  StatsCard,
  StatsGrid,
  DataTable,
  SelectField,
  StatusBadge,
  RefreshButton,
  type Column,
} from '../../components/shared'
import {
  useStaffAttendance,
  formatAttendanceTime,
  formatAttendanceDate,
  formatHoursWorked,
  ATTENDANCE_STATUS_CONFIG,
  getCurrentMonthRange,
  getLastNDaysRange,
} from '../../hooks/useStaffAttendance'
import { GeoSelfieCheckIn, type CheckInRecord } from '../../components/staff/attendance'
import type { StaffAttendance, StaffAttendanceStatus } from '../../types/hr.types'

export const Route = createFileRoute('/staff/my-attendance')({
  component: StaffMyAttendance,
})

type DateRangePreset = 'today' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'custom'

// Convert backend attendance to CheckInRecord for GeoSelfieCheckIn component
function toCheckInRecord(attendance: StaffAttendance | null): CheckInRecord | null {
  if (!attendance) return null

  const status = attendance.check_in_time
    ? (attendance.check_out_time ? 'checked_out' : 'checked_in')
    : 'not_checked_in'

  return {
    id: attendance.id,
    checkInTime: attendance.check_in_time || '',
    checkInPhoto: attendance.check_in_photo || undefined,
    checkInLocation: attendance.check_in_latitude && attendance.check_in_longitude
      ? { lat: Number(attendance.check_in_latitude), lng: Number(attendance.check_in_longitude) }
      : undefined,
    checkOutTime: attendance.check_out_time || undefined,
    checkOutPhoto: attendance.check_out_photo || undefined,
    checkOutLocation: attendance.check_out_latitude && attendance.check_out_longitude
      ? { lat: Number(attendance.check_out_latitude), lng: Number(attendance.check_out_longitude) }
      : undefined,
    hoursWorked: attendance.hours_worked_display || undefined,
    status,
    syncStatus: attendance.sync_status || 'synced',
  }
}

function StaffMyAttendance() {
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('thisMonth')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  // Use custom hook for data management
  const {
    todayAttendance,
    myAttendance,
    summary,
    isLoading,
    isCheckingIn,
    isCheckingOut,
    hasCheckedIn,
    hasCheckedOut,
    checkIn,
    checkOut,
    refresh,
    updateDateRange,
  } = useStaffAttendance()

  // Convert today's attendance for the GeoSelfieCheckIn component
  const checkInRecord = toCheckInRecord(todayAttendance)

  // Handle date range preset change
  const handlePresetChange = (preset: DateRangePreset) => {
    setDateRangePreset(preset)

    const today = new Date()
    let startDate: string
    let endDate: string = today.toISOString().split('T')[0]

    switch (preset) {
      case 'today':
        startDate = endDate
        break
      case 'last7days': {
        const range = getLastNDaysRange(7)
        startDate = range.start_date
        endDate = range.end_date
        break
      }
      case 'last30days': {
        const range = getLastNDaysRange(30)
        startDate = range.start_date
        endDate = range.end_date
        break
      }
      case 'thisMonth': {
        const range = getCurrentMonthRange()
        startDate = range.start_date
        endDate = range.end_date
        break
      }
      case 'lastMonth': {
        const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0)
        startDate = firstDayLastMonth.toISOString().split('T')[0]
        endDate = lastDayLastMonth.toISOString().split('T')[0]
        break
      }
      case 'custom':
        // Don't update range yet - wait for custom dates
        return
      default:
        return
    }

    updateDateRange(startDate, endDate)
  }

  // Handle custom date range
  const applyCustomRange = () => {
    if (customStartDate && customEndDate) {
      updateDateRange(customStartDate, customEndDate)
    }
  }

  // Check-in handler
  const handleCheckIn = async (data: {
    photo: string
    location: { lat: number; lng: number }
    timestamp: string
  }) => {
    // Round coordinates to 6 decimal places (~0.1m precision)
    // Backend DecimalField has max_digits=10, decimal_places=7
    await checkIn({
      photo: data.photo,
      latitude: Math.round(data.location.lat * 1000000) / 1000000,
      longitude: Math.round(data.location.lng * 1000000) / 1000000,
      within_geofence: true,
    })
  }

  // Check-out handler
  const handleCheckOut = async (data: {
    photo: string
    location: { lat: number; lng: number }
    timestamp: string
  }) => {
    // Round coordinates to 6 decimal places (~0.1m precision)
    // Backend DecimalField has max_digits=10, decimal_places=7
    await checkOut({
      photo: data.photo,
      latitude: Math.round(data.location.lat * 1000000) / 1000000,
      longitude: Math.round(data.location.lng * 1000000) / 1000000,
      within_geofence: true,
    })
  }

  // Table columns
  const columns: Column<StaffAttendance>[] = useMemo(() => [
    {
      key: 'date',
      header: 'Date',
      render: (record) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium">{formatAttendanceDate(record.date)}</span>
        </div>
      ),
    },
    {
      key: 'check_in_time',
      header: 'Check In',
      render: (record) => (
        <div className="flex items-center gap-2">
          {record.check_in_time ? (
            <>
              <Clock className="w-4 h-4 text-green-600" />
              <span>{formatAttendanceTime(record.check_in_time)}</span>
              {record.check_in_within_geofence && (
                <span title="Within geofence">
                  <MapPin className="w-3 h-3 text-green-500" />
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: 'check_out_time',
      header: 'Check Out',
      render: (record) => (
        <div className="flex items-center gap-2">
          {record.check_out_time ? (
            <>
              <Clock className="w-4 h-4 text-amber-600" />
              <span>{formatAttendanceTime(record.check_out_time)}</span>
              {record.check_out_within_geofence && (
                <span title="Within geofence">
                  <MapPin className="w-3 h-3 text-green-500" />
                </span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: 'hours_worked',
      header: 'Hours Worked',
      render: (record) => (
        <span className={record.hours_worked != null ? 'font-medium' : 'text-muted-foreground'}>
          {record.hours_worked_display || formatHoursWorked(record.hours_worked)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (record) => {
        const config = ATTENDANCE_STATUS_CONFIG[record.status as StaffAttendanceStatus]
        return (
          <StatusBadge variant={config?.variant || 'default'}>
            {config?.label || record.status}
          </StatusBadge>
        )
      },
    },
  ], [])

  // Preset options
  const presetOptions = [
    { value: 'today', label: 'Today' },
    { value: 'last7days', label: 'Last 7 Days' },
    { value: 'last30days', label: 'Last 30 Days' },
    { value: 'thisMonth', label: 'This Month' },
    { value: 'lastMonth', label: 'Last Month' },
    { value: 'custom', label: 'Custom Range' },
  ]

  return (
    <StaffLayout>
      <div className="space-y-6">
        <PageHeader
          title="My Attendance"
          description="View your attendance history and check-in/check-out records"
        >
          <RefreshButton onClick={refresh} isLoading={isLoading} />
        </PageHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Check-in Card */}
          <div className="lg:col-span-1">
            <GeoSelfieCheckIn
              compact
              todayRecord={checkInRecord}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
            />
          </div>

          {/* Summary Stats */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-border p-5">
              <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                Attendance Summary
                {summary && (
                  <span className="text-sm font-normal text-muted-foreground ml-2">
                    ({formatAttendanceDate(summary.start_date)} - {formatAttendanceDate(summary.end_date)})
                  </span>
                )}
              </h3>
              <StatsGrid columns={4}>
                <StatsCard
                  label="Present Days"
                  value={summary?.present_days ?? '-'}
                  icon={CheckCircle2}
                  iconBgColor="bg-green-100"
                  iconColor="text-green-600"
                />
                <StatsCard
                  label="Absent Days"
                  value={summary?.absent_days ?? '-'}
                  icon={XCircle}
                  iconBgColor="bg-red-100"
                  iconColor="text-red-600"
                />
                <StatsCard
                  label="On Leave"
                  value={summary?.on_leave_days ?? '-'}
                  icon={Calendar}
                  iconBgColor="bg-amber-100"
                  iconColor="text-amber-600"
                />
                <StatsCard
                  label="Attendance %"
                  value={summary ? `${Math.round(summary.attendance_percentage)}%` : '-'}
                  icon={TrendingUp}
                  iconBgColor="bg-blue-100"
                  iconColor="text-blue-600"
                />
              </StatsGrid>
              {summary && (
                <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total Hours Worked:</span>
                    <span className="ml-2 font-medium">{formatHoursWorked(summary.total_hours_worked)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Avg Hours/Day:</span>
                    <span className="ml-2 font-medium">{formatHoursWorked(summary.avg_hours_per_day)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <SelectField
                label="Date Range"
                value={dateRangePreset}
                onChange={(e) => handlePresetChange(e.target.value as DateRangePreset)}
                options={presetOptions}
              />
            </div>
            {dateRangePreset === 'custom' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Start Date</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">End Date</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  onClick={applyCustomRange}
                  disabled={!customStartDate || !customEndDate}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Apply
                </button>
              </>
            )}
          </div>
        </div>

        {/* Attendance History Table */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="font-semibold text-foreground">Attendance History</h3>
          </div>
          <DataTable<StaffAttendance>
            data={myAttendance}
            columns={columns}
            keyExtractor={(record) => record.id}
            isLoading={isLoading}
            emptyIcon={Clock}
            emptyMessage="No attendance records found for the selected date range."
          />
        </div>
      </div>
    </StaffLayout>
  )
}
