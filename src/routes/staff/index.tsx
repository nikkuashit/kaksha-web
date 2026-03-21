/**
 * Staff Dashboard Page
 * Main dashboard for school staff/teachers
 * Enhanced with Geo-Selfie Check-In per UX spec
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { useAuth } from '../../contexts/AuthContext'
import { employeeApi, leaveBalanceApi, holidayApi } from '../../services/api/hrApi'
import { academicsService } from '../../services/api/academicsApi'
import type { EmployeeProfile, LeaveBalanceSummary, Holiday } from '../../types/hr.types'
import { GeoSelfieCheckIn, type CheckInRecord } from '../../components/staff/attendance'
import { useStaffAttendance } from '../../hooks/useStaffAttendance'
import {
  GraduationCap,
  ClipboardCheck,
  FileSpreadsheet,
  BookOpen,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CalendarDays,
  TreePalm,
} from 'lucide-react'

export const Route = createFileRoute('/staff/')({
  component: StaffDashboard,
})

interface CourseInfo {
  id: string
  class_name: string
  subject_name: string
  class_id: number
}

// Helper to convert backend attendance to component's CheckInRecord format
function toCheckInRecord(attendance: import('../../types/hr.types').StaffAttendance | null): CheckInRecord | null {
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

function StaffDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<EmployeeProfile | null>(null)
  const [leaveSummary, setLeaveSummary] = useState<LeaveBalanceSummary | null>(null)
  const [upcomingHolidays, setUpcomingHolidays] = useState<Holiday[]>([])
  const [courses, setCourses] = useState<CourseInfo[]>([])
  const [totalStudents, setTotalStudents] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // Use the staff attendance hook for backend API integration
  const {
    todayAttendance,
    isLoading: isAttendanceLoading,
    isCheckingIn,
    isCheckingOut,
    checkIn,
    checkOut,
  } = useStaffAttendance()

  // Convert backend attendance to component format
  const checkInRecord = toCheckInRecord(todayAttendance)

  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true)
      setError(null)
      try {
        const results = await Promise.allSettled([
          employeeApi.getMyProfile(),
          leaveBalanceApi.getMySummary(),
          holidayApi.getUpcoming(5),
          academicsService.getSections({ is_active: true }),
        ])

        // Employee profile
        if (results[0].status === 'fulfilled') {
          setProfile(results[0].value)
        }

        // Leave summary
        if (results[1].status === 'fulfilled') {
          setLeaveSummary(results[1].value)
        }

        // Upcoming holidays
        if (results[2].status === 'fulfilled') {
          setUpcomingHolidays(results[2].value)
        }

        // Classes (from which we derive courses/student counts)
        if (results[3].status === 'fulfilled') {
          const classData = results[3].value.results || results[3].value
          const classArray = Array.isArray(classData) ? classData : []
          const total = classArray.reduce((sum: number, cls: any) => sum + (cls.capacity || 0), 0)
          setTotalStudents(total)
          setCourses(classArray.map((cls: any) => ({
            id: String(cls.id),
            class_name: cls.name,
            subject_name: cls.section || '',
            class_id: cls.id,
          })))
        }
      } catch (err) {
        setError('Failed to load dashboard data')
        console.error('Dashboard load error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboardData()
  }, [])

  // Check-in handler - calls backend API
  const handleCheckIn = useCallback(async (data: {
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
      within_geofence: true, // Validated client-side before this is called
    })
  }, [checkIn])

  // Check-out handler - calls backend API
  const handleCheckOut = useCallback(async (data: {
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
      within_geofence: true, // Validated client-side before this is called
    })
  }, [checkOut])

  const stats = [
    {
      label: 'My Classes',
      value: courses.length > 0 ? String(courses.length) : '-',
      icon: GraduationCap,
      color: 'bg-emerald-500',
    },
    {
      label: 'Total Students',
      value: totalStudents > 0 ? String(totalStudents) : '-',
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Leave Balance',
      value: leaveSummary ? String(leaveSummary.total_available ?? '-') : '-',
      icon: CalendarDays,
      color: 'bg-amber-500',
    },
    {
      label: 'Department',
      value: profile?.department_name || '-',
      icon: BookOpen,
      color: 'bg-purple-500',
    },
  ]

  if (loading) {
    return (
      <StaffLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </StaffLayout>
    )
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">
            Good{' '}
            {new Date().getHours() < 12
              ? 'Morning'
              : new Date().getHours() < 17
                ? 'Afternoon'
                : 'Evening'}
            , {user?.first_name || 'Teacher'}!
          </h1>
          <p className="text-emerald-100">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          {profile && (
            <p className="text-emerald-200 text-sm mt-1">
              {profile.designation_name}
              {profile.department_name ? ` | ${profile.department_name}` : ''}
            </p>
          )}
        </div>

        {error && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="text-amber-700 text-sm">{error}</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="bg-white rounded-lg border border-border p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* My Classes */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-semibold text-foreground">My Classes</h2>
              </div>
              <Link
                to="/staff/classes"
                className="text-sm text-emerald-600 hover:underline"
              >
                View All Classes
              </Link>
            </div>
            <div className="p-5">
              {courses.length > 0 ? (
                <div className="space-y-3">
                  {courses.slice(0, 5).map((course) => (
                    <div
                      key={course.id}
                      className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <GraduationCap className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{course.class_name}</p>
                        {course.subject_name && (
                          <p className="text-sm text-muted-foreground">
                            {course.subject_name}
                          </p>
                        )}
                      </div>
                      <Link
                        to="/staff/attendance"
                        search={{ class: String(course.class_id) }}
                        className="text-xs text-emerald-600 hover:underline"
                      >
                        Attendance
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <GraduationCap className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No classes assigned yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Holidays */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <TreePalm className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold text-foreground">Upcoming Holidays</h2>
            </div>
            <div className="p-5">
              {upcomingHolidays.length > 0 ? (
                <div className="space-y-3">
                  {upcomingHolidays.map((holiday) => (
                    <div
                      key={holiday.id}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                    >
                      <div className="w-2 h-2 rounded-full mt-1.5 bg-amber-500" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{holiday.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(holiday.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                        {holiday.holiday_type && (
                          <span
                            className={`inline-block mt-1 text-xs px-2 py-0.5 rounded ${
                              holiday.holiday_type === 'national'
                                ? 'bg-blue-100 text-blue-700'
                                : holiday.holiday_type === 'religious'
                                  ? 'bg-purple-100 text-purple-700'
                                  : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {holiday.holiday_type}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No upcoming holidays</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Geo-Selfie Check-In Card - Prominent position per UX spec */}
          <GeoSelfieCheckIn
            compact
            todayRecord={checkInRecord}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
          />

          {/* Quick Actions */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <Link
                to="/staff/attendance"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <ClipboardCheck className="w-8 h-8 text-emerald-600" />
                <span className="text-sm font-medium text-foreground">Mark Attendance</span>
              </Link>
              <Link
                to="/staff/grades"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <FileSpreadsheet className="w-8 h-8 text-blue-600" />
                <span className="text-sm font-medium text-foreground">Enter Grades</span>
              </Link>
              <Link
                to="/staff/leave"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <CalendarDays className="w-8 h-8 text-purple-600" />
                <span className="text-sm font-medium text-foreground">Apply Leave</span>
              </Link>
              <Link
                to="/staff/classes"
                className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 transition-colors group"
              >
                <GraduationCap className="w-8 h-8 text-amber-600" />
                <span className="text-sm font-medium text-foreground">My Classes</span>
              </Link>
            </div>
          </div>

          {/* Employee Info */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-semibold text-foreground">My Info</h2>
              </div>
              <Link
                to="/staff/profile"
                className="text-sm text-emerald-600 hover:underline"
              >
                View Profile
              </Link>
            </div>
            <div className="p-5">
              {profile ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 pb-4 border-b border-border">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        Employee ID: {profile.employee_code || '-'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {profile.employment_type || 'Permanent'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 pb-4 border-b border-border">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {profile.designation_name || 'Not assigned'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Designation</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mt-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        Joined{' '}
                        {profile.joining_date
                          ? new Date(profile.joining_date).toLocaleDateString('en-US', {
                              month: 'long',
                              year: 'numeric',
                            })
                          : '-'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {profile.tenure_years
                          ? `${profile.tenure_years} year(s)`
                          : ''}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Profile not configured</p>
                  <p className="text-xs mt-1">Contact admin to set up your employee profile</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </StaffLayout>
  )
}
