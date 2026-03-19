/**
 * Admin Employee Management Page
 * Full CRUD interface for managing employee profiles, hierarchy, and assignments
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  Plus,
  RefreshCw,
  Search,
  UserCog,
  Users,
  Building2,
  Network,
  Edit,
  Trash2,
  X,
  ChevronDown,
  ChevronRight,
  Check,
  Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import type {
  EmployeeProfile,
  EmployeeCreatePayload,
  EmployeeUpdatePayload,
  EmploymentStatus,
  EmploymentType,
  Department,
  Designation,
  OrgChartNode,
} from '../../types/hr.types'
import { authService, type UserProfile } from '../../services/api/authService'
import { employeeApi, departmentApi, designationApi } from '../../services/api/hrApi'

export const Route = createFileRoute('/admin/employees')({
  component: EmployeesManager,
})

const EMPLOYMENT_STATUSES: { value: EmploymentStatus; label: string; color: string }[] = [
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-700' },
  { value: 'on_leave', label: 'On Leave', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'probation', label: 'Probation', color: 'bg-blue-100 text-blue-700' },
  { value: 'resigned', label: 'Resigned', color: 'bg-orange-100 text-orange-700' },
  { value: 'terminated', label: 'Terminated', color: 'bg-red-100 text-red-700' },
  { value: 'retired', label: 'Retired', color: 'bg-gray-100 text-gray-700' },
]

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: 'permanent', label: 'Permanent' },
  { value: 'contract', label: 'Contract' },
  { value: 'probation', label: 'Probation' },
  { value: 'temporary', label: 'Temporary' },
]

function EmployeesManager() {
  // Data state
  const [employees, setEmployees] = useState<EmployeeProfile[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [designations, setDesignations] = useState<Designation[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])
  const [orgChart, setOrgChart] = useState<OrgChartNode[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Tab state - list view or org chart
  const [activeTab, setActiveTab] = useState<'list' | 'hierarchy'>('list')

  // Filters
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProfile | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [formData, setFormData] = useState<{
    user_id: number | null
    employee_code: string
    department: string
    designation: string
    is_department_head: boolean
    reports_to: string
    joining_date: string
    confirmation_date: string
    employment_status: EmploymentStatus
    employment_type: EmploymentType
    work_days_per_week: number
    resignation_date: string
    last_working_date: string
    exit_reason: string
  }>({
    user_id: null,
    employee_code: '',
    department: '',
    designation: '',
    is_department_head: false,
    reports_to: '',
    joining_date: '',
    confirmation_date: '',
    employment_status: 'active',
    employment_type: 'permanent',
    work_days_per_week: 5,
    resignation_date: '',
    last_working_date: '',
    exit_reason: '',
  })

  // Fetch all data
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [employeesData, departmentsData, designationsData] = await Promise.all([
        employeeApi.getAll({
          department: departmentFilter || undefined,
          status: statusFilter || undefined,
          search: search || undefined,
        }),
        departmentApi.getAll({ is_active: true }),
        designationApi.getAll(),
      ])
      setEmployees(employeesData)
      setDepartments(departmentsData)
      setDesignations(designationsData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }, [departmentFilter, statusFilter, search])

  // Fetch users for create modal
  // Note: Backend validates if a user already has an employee profile
  const fetchAvailableUsers = useCallback(async () => {
    try {
      const response = await authService.getUsers({ page: 1, page_size: 1000 })
      const usersData = Array.isArray(response) ? response : (response.results || [])
      setUsers(usersData)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }, [])

  // Fetch org chart
  const fetchOrgChart = useCallback(async () => {
    try {
      const data = await employeeApi.getOrgChart()
      setOrgChart(data)
    } catch (error) {
      console.error('Failed to fetch org chart:', error)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (activeTab === 'hierarchy') {
      fetchOrgChart()
    }
  }, [activeTab, fetchOrgChart])

  // Handlers
  const resetForm = () => {
    setFormData({
      user_id: null,
      employee_code: '',
      department: '',
      designation: '',
      is_department_head: false,
      reports_to: '',
      joining_date: '',
      confirmation_date: '',
      employment_status: 'active',
      employment_type: 'permanent',
      work_days_per_week: 5,
      resignation_date: '',
      last_working_date: '',
      exit_reason: '',
    })
  }

  const openCreateModal = () => {
    resetForm()
    fetchAvailableUsers()
    setIsCreateModalOpen(true)
  }

  const openEditModal = (employee: EmployeeProfile) => {
    setSelectedEmployee(employee)
    setFormData({
      user_id: null,
      employee_code: employee.employee_code,
      department: employee.department,
      designation: employee.designation,
      is_department_head: employee.is_department_head,
      reports_to: employee.reports_to || '',
      joining_date: employee.joining_date,
      confirmation_date: employee.confirmation_date || '',
      employment_status: employee.employment_status,
      employment_type: employee.employment_type,
      work_days_per_week: employee.work_days_per_week,
      resignation_date: employee.resignation_date || '',
      last_working_date: employee.last_working_date || '',
      exit_reason: employee.exit_reason || '',
    })
    setIsEditModalOpen(true)
  }

  const openDeleteDialog = (employee: EmployeeProfile) => {
    setSelectedEmployee(employee)
    setIsDeleteDialogOpen(true)
  }

  const handleCreate = async () => {
    if (!formData.user_id || !formData.employee_code || !formData.joining_date) {
      toast.error('Please fill in required fields')
      return
    }

    setIsSubmitting(true)
    try {
      const payload: EmployeeCreatePayload = {
        user_id: formData.user_id,
        employee_code: formData.employee_code,
        department: formData.department || undefined,
        designation: formData.designation || undefined,
        is_department_head: formData.is_department_head,
        reports_to: formData.reports_to || undefined,
        joining_date: formData.joining_date,
        confirmation_date: formData.confirmation_date || undefined,
        employment_status: formData.employment_status,
        employment_type: formData.employment_type,
        work_days_per_week: formData.work_days_per_week,
      }
      await employeeApi.create(payload)
      toast.success('Employee profile created successfully')
      setIsCreateModalOpen(false)
      fetchData()
    } catch (error) {
      console.error('Failed to create employee:', error)
      toast.error('Failed to create employee profile')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdate = async () => {
    if (!selectedEmployee) {return}

    setIsSubmitting(true)
    try {
      const payload: EmployeeUpdatePayload = {
        department: formData.department || undefined,
        designation: formData.designation || undefined,
        is_department_head: formData.is_department_head,
        reports_to: formData.reports_to || null,
        confirmation_date: formData.confirmation_date || null,
        employment_status: formData.employment_status,
        employment_type: formData.employment_type,
        work_days_per_week: formData.work_days_per_week,
        resignation_date: formData.resignation_date || null,
        last_working_date: formData.last_working_date || null,
        exit_reason: formData.exit_reason,
      }
      await employeeApi.update(selectedEmployee.id, payload)
      toast.success('Employee profile updated successfully')
      setIsEditModalOpen(false)
      setSelectedEmployee(null)
      fetchData()
    } catch (error) {
      console.error('Failed to update employee:', error)
      toast.error('Failed to update employee profile')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedEmployee) {return}

    setIsSubmitting(true)
    try {
      await employeeApi.delete(selectedEmployee.id)
      toast.success('Employee profile deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedEmployee(null)
      fetchData()
    } catch (error) {
      console.error('Failed to delete employee:', error)
      toast.error('Failed to delete employee profile')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get status color
  const getStatusColor = (status: EmploymentStatus) => {
    const statusInfo = EMPLOYMENT_STATUSES.find(s => s.value === status)
    return statusInfo?.color || 'bg-gray-100 text-gray-700'
  }

  // Filter employees
  const filteredEmployees = employees.filter(emp => {
    if (search && !emp.name.toLowerCase().includes(search.toLowerCase()) &&
        !emp.employee_code.toLowerCase().includes(search.toLowerCase()) &&
        !emp.email.toLowerCase().includes(search.toLowerCase())) {
      return false
    }
    return true
  })

  // Stats
  const stats = {
    total: employees.length,
    active: employees.filter(e => e.employment_status === 'active').length,
    onLeave: employees.filter(e => e.employment_status === 'on_leave').length,
    departmentHeads: employees.filter(e => e.is_department_head).length,
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Employees</h1>
            <p className="text-sm text-muted-foreground">
              Manage employee profiles, reporting structure, and assignments
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Employee
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Employees</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Check className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Calendar className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.onLeave}</p>
                <p className="text-sm text-muted-foreground">On Leave</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.departmentHeads}</p>
                <p className="text-sm text-muted-foreground">Dept. Heads</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-border">
          <nav className="flex gap-4">
            <button
              onClick={() => setActiveTab('list')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'list'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <UserCog className="w-4 h-4" />
                Employee List
              </div>
            </button>
            <button
              onClick={() => setActiveTab('hierarchy')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'hierarchy'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4" />
                Organization Hierarchy
              </div>
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'list' ? (
          <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by name, code, or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">All Statuses</option>
                  {EMPLOYMENT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              {isLoading ? (
                <div className="p-8 text-center">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                  <p className="mt-2 text-muted-foreground">Loading employees...</p>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="p-8 text-center">
                  <Users className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-muted-foreground">No employees found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Employee
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Department
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Designation
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Reports To
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Tenure
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredEmployees.map((employee) => (
                        <tr key={employee.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{employee.name}</p>
                                <p className="text-sm text-muted-foreground">{employee.employee_code}</p>
                              </div>
                              {employee.is_department_head && (
                                <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded">
                                  Head
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm">{employee.department_name || '-'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm">{employee.designation_name || '-'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm">{employee.reports_to_name || '-'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${getStatusColor(employee.employment_status)}`}>
                              {EMPLOYMENT_STATUSES.find(s => s.value === employee.employment_status)?.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm">
                              {employee.tenure_years > 0
                                ? `${employee.tenure_years}y ${employee.tenure_months % 12}m`
                                : `${employee.tenure_months}m`}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditModal(employee)}
                                className="p-1.5 hover:bg-muted rounded transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openDeleteDialog(employee)}
                                className="p-1.5 hover:bg-destructive/10 text-destructive rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          // Organization Hierarchy View
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-medium mb-4">Organization Chart</h3>
            {orgChart.length === 0 ? (
              <div className="text-center py-8">
                <Network className="w-12 h-12 mx-auto text-muted-foreground/50" />
                <p className="mt-2 text-muted-foreground">No organization structure defined</p>
                <p className="text-sm text-muted-foreground">Add employees and set up reporting relationships</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orgChart.map((node) => (
                  <OrgChartNodeComponent key={node.id} node={node} level={0} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsCreateModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
            <div className="sticky top-0 bg-white border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add Employee Profile</h2>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* User Selection */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  User <span className="text-destructive">*</span>
                </label>
                <select
                  value={formData.user_id || ''}
                  onChange={(e) => setFormData({ ...formData, user_id: parseInt(e.target.value, 10) || null })}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Select a user</option>
                  {users.map((user) => (
                    <option key={user.pk} value={user.pk}>
                      {user.first_name} {user.last_name} ({user.email})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Select a user to create their employee profile
                </p>
              </div>

              {/* Employee Code */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Employee Code <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={formData.employee_code}
                  onChange={(e) => setFormData({ ...formData, employee_code: e.target.value })}
                  placeholder="e.g., EMP001"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Department & Designation */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Select department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Designation</label>
                  <select
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Select designation</option>
                    {designations.map((desg) => (
                      <option key={desg.id} value={desg.id}>
                        {desg.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Department Head & Reports To */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_department_head"
                    checked={formData.is_department_head}
                    onChange={(e) => setFormData({ ...formData, is_department_head: e.target.checked })}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <label htmlFor="is_department_head" className="text-sm font-medium">
                    Department Head
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reports To</label>
                  <select
                    value={formData.reports_to}
                    onChange={(e) => setFormData({ ...formData, reports_to: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Select manager</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.designation_name || 'No designation'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Joining Date <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.joining_date}
                    onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Confirmation Date</label>
                  <input
                    type="date"
                    value={formData.confirmation_date}
                    onChange={(e) => setFormData({ ...formData, confirmation_date: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Employment Type & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Employment Type</label>
                  <select
                    value={formData.employment_type}
                    onChange={(e) => setFormData({ ...formData, employment_type: e.target.value as EmploymentType })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {EMPLOYMENT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Employment Status</label>
                  <select
                    value={formData.employment_status}
                    onChange={(e) => setFormData({ ...formData, employment_status: e.target.value as EmploymentStatus })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {EMPLOYMENT_STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Work Days */}
              <div>
                <label className="block text-sm font-medium mb-1">Work Days Per Week</label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={formData.work_days_per_week}
                  onChange={(e) => setFormData({ ...formData, work_days_per_week: parseInt(e.target.value, 10) || 5 })}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-border px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={isSubmitting}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Creating...' : 'Create Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsEditModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
            <div className="sticky top-0 bg-white border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Edit Employee: {selectedEmployee.name}</h2>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Employee Info (read-only) */}
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-lg font-medium text-primary">
                      {selectedEmployee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{selectedEmployee.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedEmployee.email}</p>
                    <p className="text-sm text-muted-foreground">Code: {selectedEmployee.employee_code}</p>
                  </div>
                </div>
              </div>

              {/* Department & Designation */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Select department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Designation</label>
                  <select
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Select designation</option>
                    {designations.map((desg) => (
                      <option key={desg.id} value={desg.id}>
                        {desg.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Department Head & Reports To */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit_is_department_head"
                    checked={formData.is_department_head}
                    onChange={(e) => setFormData({ ...formData, is_department_head: e.target.checked })}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <label htmlFor="edit_is_department_head" className="text-sm font-medium">
                    Department Head
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reports To</label>
                  <select
                    value={formData.reports_to}
                    onChange={(e) => setFormData({ ...formData, reports_to: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">No manager</option>
                    {employees
                      .filter(emp => emp.id !== selectedEmployee.id)
                      .map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.designation_name || 'No designation'})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formData.joining_date}
                    disabled
                    className="w-full px-4 py-2 border border-border rounded-lg bg-muted/50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Confirmation Date</label>
                  <input
                    type="date"
                    value={formData.confirmation_date}
                    onChange={(e) => setFormData({ ...formData, confirmation_date: e.target.value })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              {/* Employment Type & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Employment Type</label>
                  <select
                    value={formData.employment_type}
                    onChange={(e) => setFormData({ ...formData, employment_type: e.target.value as EmploymentType })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {EMPLOYMENT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Employment Status</label>
                  <select
                    value={formData.employment_status}
                    onChange={(e) => setFormData({ ...formData, employment_status: e.target.value as EmploymentStatus })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {EMPLOYMENT_STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Work Days */}
              <div>
                <label className="block text-sm font-medium mb-1">Work Days Per Week</label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={formData.work_days_per_week}
                  onChange={(e) => setFormData({ ...formData, work_days_per_week: parseInt(e.target.value, 10) || 5 })}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Exit Information (visible when status is resigned/terminated) */}
              {(formData.employment_status === 'resigned' || formData.employment_status === 'terminated') && (
                <div className="space-y-4 pt-4 border-t border-border">
                  <h4 className="font-medium text-sm">Exit Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Resignation Date</label>
                      <input
                        type="date"
                        value={formData.resignation_date}
                        onChange={(e) => setFormData({ ...formData, resignation_date: e.target.value })}
                        className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Last Working Date</label>
                      <input
                        type="date"
                        value={formData.last_working_date}
                        onChange={(e) => setFormData({ ...formData, last_working_date: e.target.value })}
                        className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Exit Reason</label>
                    <textarea
                      value={formData.exit_reason}
                      onChange={(e) => setFormData({ ...formData, exit_reason: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="sticky bottom-0 bg-white border-t border-border px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={isSubmitting}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {isDeleteDialogOpen && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsDeleteDialogOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md m-4 p-6">
            <h3 className="text-lg font-semibold mb-2">Delete Employee Profile</h3>
            <p className="text-muted-foreground mb-4">
              Are you sure you want to delete the employee profile for{' '}
              <strong>{selectedEmployee.name}</strong>? This will remove their HR record
              but keep their user account.
            </p>
            {selectedEmployee.subordinate_count > 0 && (
              <div className="p-3 bg-yellow-50 text-yellow-800 rounded-lg mb-4 text-sm">
                ⚠️ This employee has {selectedEmployee.subordinate_count} subordinate(s).
                Their reporting structure will need to be updated.
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsDeleteDialogOpen(false)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isSubmitting}
                className="px-4 py-2 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

// Organization Chart Node Component
function OrgChartNodeComponent({ node, level }: { node: OrgChartNode; level: number }) {
  const [isExpanded, setIsExpanded] = useState(level < 2)

  const hasSubordinates = node.subordinates && node.subordinates.length > 0

  return (
    <div className={level > 0 ? 'ml-6 border-l-2 border-border pl-4' : ''}>
      <div
        className={`flex items-center gap-2 p-3 rounded-lg ${
          node.is_department_head ? 'bg-blue-50' : 'bg-muted/30'
        } hover:bg-muted/50 transition-colors cursor-pointer`}
        onClick={() => hasSubordinates && setIsExpanded(!isExpanded)}
      >
        {hasSubordinates ? (
          isExpanded ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )
        ) : (
          <div className="w-4" />
        )}
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-medium text-primary">
            {node.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{node.name}</p>
          <p className="text-xs text-muted-foreground truncate">
            {node.designation || 'No designation'}
            {node.department && ` • ${node.department}`}
          </p>
        </div>
        {node.is_department_head && (
          <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded flex-shrink-0">
            Head
          </span>
        )}
        {hasSubordinates && (
          <span className="px-2 py-0.5 text-xs text-muted-foreground bg-muted rounded flex-shrink-0">
            {node.subordinates.length}
          </span>
        )}
      </div>
      {isExpanded && hasSubordinates && (
        <div className="mt-1 space-y-1">
          {node.subordinates.map((child) => (
            <OrgChartNodeComponent key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  )
}
