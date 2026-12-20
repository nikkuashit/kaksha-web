/**
 * Admin Leave Calendar Page
 * Calendar view of all approved leaves across the organization
 * Supports filtering by department, employee, and leave type
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  RefreshCw,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  User,
  Building2,
  CalendarCheck,
} from 'lucide-react'
import { toLocalIso } from '../../lib/attendanceDates'
import { toast } from 'sonner'
import type { LeaveRequest, LeaveType, Department } from '../../types/hr.types'
import { leaveRequestApi, leaveTypeApi, departmentApi } from '../../services/api/hrApi'
import type { EmployeeMinimal } from '../../types/hr.types'
import { employeeApi } from '../../services/api/hrApi'

export const Route = createFileRoute('/admin/leave-calendar')({
  component: LeaveCalendarPage,
})

interface CalendarDay {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  leaves: LeaveRequest[]
}

function LeaveCalendarPage() {
  // Data state
  const [leaves, setLeaves] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [employees, setEmployees] = useState<EmployeeMinimal[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null)

  // Filters
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Calendar helpers
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const { startOfCalendar, endOfCalendar } = useMemo(() => {
    const som = new Date(year, month, 1)
    const eom = new Date(year, month + 1, 0)
    const soc = new Date(som)
    soc.setDate(soc.getDate() - soc.getDay())
    const eoc = new Date(eom)
    eoc.setDate(eoc.getDate() + (6 - eoc.getDay()))
    return { startOfCalendar: soc, endOfCalendar: eoc }
  }, [year, month])

  // Fetch data
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const startDate = toLocalIso(startOfCalendar)
      const endDate = toLocalIso(endOfCalendar)

      const params: {
        start_date: string
        end_date: string
        department?: string
        employee?: string
        leave_type?: string
      } = {
        start_date: startDate,
        end_date: endDate,
      }

      if (departmentFilter) {params.department = departmentFilter}
      if (employeeFilter) {params.employee = employeeFilter}
      if (leaveTypeFilter) {params.leave_type = leaveTypeFilter}

      const [leavesData, typesData, deptsData] = await Promise.all([
        leaveRequestApi.calendar(params),
        leaveTypeApi.getAll({ is_active: true }),
        departmentApi.getAll({ is_active: true }),
      ])

      const leavesArray = Array.isArray(leavesData) ? leavesData : (leavesData as unknown as { results: LeaveRequest[] }).results || []
      const typesArray = Array.isArray(typesData) ? typesData : (typesData as unknown as { results: LeaveType[] }).results || []
      const deptsArray = Array.isArray(deptsData) ? deptsData : (deptsData as unknown as { results: Department[] }).results || []

      setLeaves(leavesArray)
      setLeaveTypes(typesArray)
      setDepartments(deptsArray)
    } catch (error) {
      console.error('Failed to fetch calendar data:', error)
      toast.error('Failed to load leave calendar')
    } finally {
      setIsLoading(false)
    }
  }, [startOfCalendar, endOfCalendar, departmentFilter, employeeFilter, leaveTypeFilter])

  // Fetch employees when department filter changes
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const params = departmentFilter ? { department: departmentFilter } : {}
        const data = await employeeApi.getAll(params)
        const empArray = Array.isArray(data) ? data : (data as unknown as { results: EmployeeMinimal[] }).results || []
        setEmployees(empArray)
      } catch (error) {
        console.error('Failed to fetch employees:', error)
      }
    }
    fetchEmployees()
  }, [departmentFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Generate calendar days
  const generateCalendarDays = (): CalendarDay[] => {
    const days: CalendarDay[] = []
    const currentDay = new Date(startOfCalendar)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    while (currentDay <= endOfCalendar) {
      const dayLeaves = leaves.filter(leave => {
        const leaveStart = new Date(leave.start_date)
        const leaveEnd = new Date(leave.end_date)
        const checkDay = new Date(currentDay)
        checkDay.setHours(0, 0, 0, 0)
        leaveStart.setHours(0, 0, 0, 0)
        leaveEnd.setHours(0, 0, 0, 0)
        return checkDay >= leaveStart && checkDay <= leaveEnd
      })

      days.push({
        date: new Date(currentDay),
        isCurrentMonth: currentDay.getMonth() === currentDate.getMonth(),
        isToday: currentDay.getTime() === today.getTime(),
        leaves: dayLeaves,
      })

      currentDay.setDate(currentDay.getDate() + 1)
    }

    return days
  }

  const calendarDays = generateCalendarDays()

  // Handlers
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  const clearFilters = () => {
    setDepartmentFilter('')
    setEmployeeFilter('')
    setLeaveTypeFilter('')
  }

  const monthYear = currentDate.toLocaleDateString(intlLocale(), {
    month: 'long',
    year: 'numeric',
  })

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <AdminLayout width="wide">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Leave Calendar</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              View all approved leaves across the organization
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filters
              {(departmentFilter || employeeFilter || leaveTypeFilter) && (
                <span className="px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                  {[departmentFilter, employeeFilter, leaveTypeFilter].filter(Boolean).length}
                </span>
              )}
            </button>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium">Filters</h3>
              {(departmentFilter || employeeFilter || leaveTypeFilter) && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-primary hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Building2 className="w-4 h-4 inline mr-1" />
                  Department
                </label>
                <select
                  value={departmentFilter}
                  onChange={(e) => {
                    setDepartmentFilter(e.target.value)
                    setEmployeeFilter('') // Reset employee filter
                  }}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  <User className="w-4 h-4 inline mr-1" />
                  Employee
                </label>
                <select
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  disabled={!departmentFilter && employees.length === 0}
                >
                  <option value="">All Employees</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employee_code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  <CalendarCheck className="w-4 h-4 inline mr-1" />
                  Leave Type
                </label>
                <select
                  value={leaveTypeFilter}
                  onChange={(e) => setLeaveTypeFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">All Leave Types</option>
                  {leaveTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Calendar Navigation */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">{monthYear}</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Today
              </button>
              <button
                onClick={prevMonth}
                className="p-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextMonth}
                className="p-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          {isLoading ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">Loading calendar...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {/* Week days header */}
              <div className="grid grid-cols-7 gap-px bg-border mb-px">
                {weekDays.map((day) => (
                  <div
                    key={day}
                    className="bg-muted/50 px-3 py-2 text-center text-sm font-medium text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className="grid grid-cols-7 gap-px bg-border">
                {calendarDays.map((day, index) => (
                  <div
                    key={index}
                    className={`bg-white min-h-[100px] p-2 ${
                      !day.isCurrentMonth ? 'opacity-50' : ''
                    } ${day.isToday ? 'ring-2 ring-primary ring-inset' : ''}`}
                  >
                    <div
                      className={`text-sm font-medium mb-1 ${
                        day.isToday
                          ? 'bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center'
                          : ''
                      }`}
                    >
                      {day.date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {day.leaves.slice(0, 3).map((leave) => (
                        <button
                          key={leave.id}
                          onClick={() => setSelectedLeave(leave)}
                          className="w-full text-left text-xs px-1.5 py-0.5 rounded truncate hover:opacity-80 transition-opacity"
                          style={{ backgroundColor: leave.leave_type_color }}
                          title={`${leave.employee_name} - ${leave.leave_type_name}`}
                        >
                          <span className="text-white font-medium">
                            {leave.employee_name.split(' ')[0]}
                          </span>
                        </button>
                      ))}
                      {day.leaves.length > 3 && (
                        <p className="text-xs text-muted-foreground px-1.5">
                          +{day.leaves.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="bg-white rounded-lg border border-border p-4">
          <h3 className="font-medium mb-3">Leave Types</h3>
          <div className="flex flex-wrap gap-4">
            {leaveTypes.map((type) => (
              <div key={type.id} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: type.color }}
                />
                <span className="text-sm">{type.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leave Detail Modal */}
      {selectedLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSelectedLeave(null)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md m-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Leave Details</h3>
              <button
                onClick={() => setSelectedLeave(null)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Employee</p>
                <p className="font-medium">{selectedLeave.employee_name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedLeave.employee_code}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Leave Type</p>
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: selectedLeave.leave_type_color }}
                  />
                  <span className="font-medium">{selectedLeave.leave_type_name}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-medium">
                  {new Date(selectedLeave.start_date).toLocaleDateString(intlLocale())}
                  {selectedLeave.start_date !== selectedLeave.end_date &&
                    ` - ${new Date(selectedLeave.end_date).toLocaleDateString(intlLocale())}`}
                </p>
                <p className="text-sm">
                  {selectedLeave.total_days} day
                  {selectedLeave.total_days !== 1 ? 's' : ''}
                </p>
              </div>
              {selectedLeave.reason && (
                <div>
                  <p className="text-sm text-muted-foreground">Reason</p>
                  <p>{selectedLeave.reason}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
