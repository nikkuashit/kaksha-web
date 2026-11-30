/**
 * Admin Leave Reports Page
 * Generate and view leave utilization reports with various filters
 * Export functionality for CSV downloads
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  RefreshCw,
  FileBarChart,
  Download,
  TrendingUp,
  Users,
  Calendar,
  Building2,
  User,
  CalendarCheck,
  BarChart3,
  PieChart,
} from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'
import type { LeaveType, Department } from '../../types/hr.types'
import { leaveRequestApi, leaveTypeApi, departmentApi, employeeApi } from '../../services/api/hrApi'
import type { EmployeeMinimal } from '../../types/hr.types'

export const Route = createFileRoute('/admin/leave-reports')({
  component: LeaveReportsPage,
})

interface LeaveReport {
  year: number
  filters: {
    department_id: string | null
    leave_type_id: string | null
    employee_id: string | null
  }
  summary: {
    total_requests: number
    total_days: number
    avg_days_per_request: number
  }
  by_leave_type: Array<{
    leave_type_id: string
    leave_type_name: string
    leave_type_code: string
    leave_type_color: string
    count: number
    total_days: number
    avg_days: number
  }>
  by_department: Array<{
    department_id: string
    department_name: string
    count: number
    total_days: number
    avg_days: number
  }>
  by_month: Array<{
    month: number
    month_name: string
    count: number
    total_days: number
  }>
  top_employees: Array<{
    employee_id: string
    employee_name: string
    employee_code: string
    department: string
    designation: string
    total_days: number
    request_count: number
  }>
  utilization: {
    employee_name: string
    total_quota: number
    total_used: number
    utilization_rate: number
    remaining: number
  } | null
}

function LeaveReportsPage() {
  // Data state
  const [report, setReport] = useState<LeaveReport | null>(null)
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [employees, setEmployees] = useState<EmployeeMinimal[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  // Filters
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear())
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('')

  // Year options
  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i)

  // Fetch master data
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [typesData, deptsData] = await Promise.all([
          leaveTypeApi.getAll({ is_active: true }),
          departmentApi.getAll({ is_active: true }),
        ])

        const typesArray = Array.isArray(typesData) ? typesData : (typesData as unknown as { results: LeaveType[] }).results || []
        const deptsArray = Array.isArray(deptsData) ? deptsData : (deptsData as unknown as { results: Department[] }).results || []

        setLeaveTypes(typesArray)
        setDepartments(deptsArray)
      } catch (error) {
        console.error('Failed to fetch master data:', error)
      }
    }
    fetchMasterData()
  }, [])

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
    if (departmentFilter) {
      fetchEmployees()
    } else {
      setEmployees([])
    }
  }, [departmentFilter])

  // Fetch report
  const fetchReport = useCallback(async () => {
    setIsLoading(true)
    try {
      const params: {
        year: number
        department?: string
        employee?: string
        leave_type?: string
      } = {
        year: yearFilter,
      }

      if (departmentFilter) {params.department = departmentFilter}
      if (employeeFilter) {params.employee = employeeFilter}
      if (leaveTypeFilter) {params.leave_type = leaveTypeFilter}

      const data = await leaveRequestApi.reports(params)
      setReport(data as LeaveReport)
    } catch (error) {
      console.error('Failed to fetch report:', error)
      toast.error('Failed to load leave report')
    } finally {
      setIsLoading(false)
    }
  }, [yearFilter, departmentFilter, employeeFilter, leaveTypeFilter])

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  // Export handler
  const handleExport = async () => {
    setIsExporting(true)
    try {
      const params: {
        year: number
        department?: string
        leave_type?: string
        status?: string
      } = {
        year: yearFilter,
        status: 'approved',
      }

      if (departmentFilter) {params.department = departmentFilter}
      if (leaveTypeFilter) {params.leave_type = leaveTypeFilter}

      // Download CSV
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/hr/leave-requests/export_report/`,
        { params, responseType: 'blob' }
      )

      const blob = response.data as Blob
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `leave_report_${yearFilter}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('Report exported successfully')
    } catch (error) {
      console.error('Failed to export report:', error)
      toast.error('Failed to export report')
    } finally {
      setIsExporting(false)
    }
  }

  const clearFilters = () => {
    setDepartmentFilter('')
    setEmployeeFilter('')
    setLeaveTypeFilter('')
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Leave Reports</h1>
            <p className="text-sm text-muted-foreground">
              View leave utilization reports and analytics
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleExport}
              disabled={isExporting || isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              <Download className={`w-4 h-4 ${isExporting ? 'animate-pulse' : ''}`} />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button
              onClick={fetchReport}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Filters</h3>
            {(departmentFilter || employeeFilter || leaveTypeFilter) && (
              <button
                onClick={clearFilters}
                className="text-sm text-primary hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Year
              </label>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(parseInt(e.target.value, 10))}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                <Building2 className="w-4 h-4 inline mr-1" />
                Department
              </label>
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value)
                  setEmployeeFilter('')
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

        {isLoading ? (
          <div className="bg-white rounded-lg border border-border p-8">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">Generating report...</p>
            </div>
          </div>
        ) : report ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileBarChart className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{report.summary.total_requests}</p>
                    <p className="text-sm text-muted-foreground">Total Requests</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <Calendar className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{report.summary.total_days.toFixed(1)}</p>
                    <p className="text-sm text-muted-foreground">Total Days</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {report.summary.avg_days_per_request.toFixed(1)}
                    </p>
                    <p className="text-sm text-muted-foreground">Avg Days/Request</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Employee Utilization (if filtered by employee) */}
            {report.utilization && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Employee Utilization - {report.utilization.employee_name}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Quota</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {report.utilization.total_quota.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Used</p>
                    <p className="text-2xl font-bold text-emerald-600">
                      {report.utilization.total_used.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Remaining</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {report.utilization.remaining.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Utilization Rate</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {report.utilization.utilization_rate.toFixed(1)}%
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-emerald-600 h-4 rounded-full transition-all"
                      style={{
                        width: `${Math.min(report.utilization.utilization_rate, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* By Leave Type */}
            {report.by_leave_type.length > 0 && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  By Leave Type
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Leave Type
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Requests
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Total Days
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Avg Days
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.by_leave_type.map((item) => (
                        <tr key={item.leave_type_id} className="hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: item.leave_type_color }}
                              />
                              <span className="font-medium">{item.leave_type_name}</span>
                              <span className="text-sm text-muted-foreground">
                                ({item.leave_type_code})
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">{item.count}</td>
                          <td className="px-4 py-3 text-center font-medium">
                            {item.total_days.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-center text-muted-foreground">
                            {item.avg_days.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* By Department */}
            {report.by_department.length > 0 && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  By Department
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Department
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Requests
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Total Days
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Avg Days
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.by_department.map((item) => (
                        <tr key={item.department_id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium">{item.department_name}</td>
                          <td className="px-4 py-3 text-center">{item.count}</td>
                          <td className="px-4 py-3 text-center font-medium">
                            {item.total_days.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-center text-muted-foreground">
                            {item.avg_days.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Monthly Trend */}
            {report.by_month.length > 0 && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Monthly Trend
                </h3>
                <div className="space-y-2">
                  {report.by_month.map((item) => (
                    <div key={item.month} className="flex items-center gap-4">
                      <div className="w-20 text-sm font-medium">{item.month_name}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-6">
                            <div
                              className="bg-emerald-600 h-6 rounded-full flex items-center justify-end px-2 text-xs text-white font-medium"
                              style={{
                                width: `${Math.max((item.total_days / report.summary.total_days) * 100, 5)}%`,
                              }}
                            >
                              {item.total_days > 0 && item.total_days.toFixed(1)}
                            </div>
                          </div>
                          <div className="w-16 text-sm text-muted-foreground text-right">
                            {item.count} req
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top Employees */}
            {report.top_employees.length > 0 && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Top 10 Employees by Leave Days
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Employee
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Department
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Designation
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Requests
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">
                          Total Days
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.top_employees.map((item, index) => (
                        <tr key={item.employee_id} className="hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium">{item.employee_name}</p>
                              <p className="text-sm text-muted-foreground">
                                {item.employee_code}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3">{item.department}</td>
                          <td className="px-4 py-3">{item.designation}</td>
                          <td className="px-4 py-3 text-center">{item.request_count}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="font-bold text-emerald-600">
                              {item.total_days.toFixed(1)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </AdminLayout>
  )
}
