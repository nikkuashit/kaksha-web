/**
 * useEmployees - Custom hooks for employee management
 */

import { useState, useCallback, useEffect } from 'react'
import { toast } from 'sonner'
import { employeeApi, departmentApi, designationApi } from '../services/api/hrApi'
import { authService, type UserProfile } from '../services/api/authService'
import type {
  EmployeeProfile,
  EmployeeCreatePayload,
  EmployeeUpdatePayload,
  EmploymentStatus,
  EmploymentType,
  Department,
  Designation,
  OrgChartNode,
} from '../types/hr.types'

export interface EmployeeFormData {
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
}

export const getDefaultEmployeeForm = (): EmployeeFormData => ({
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

export const EMPLOYMENT_STATUSES: { value: EmploymentStatus; label: string; color: string }[] = [
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-700' },
  { value: 'on_leave', label: 'On Leave', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'probation', label: 'Probation', color: 'bg-blue-100 text-blue-700' },
  { value: 'resigned', label: 'Resigned', color: 'bg-orange-100 text-orange-700' },
  { value: 'terminated', label: 'Terminated', color: 'bg-red-100 text-red-700' },
  { value: 'retired', label: 'Retired', color: 'bg-gray-100 text-gray-700' },
]

export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: 'permanent', label: 'Permanent' },
  { value: 'contract', label: 'Contract' },
  { value: 'probation', label: 'Probation' },
  { value: 'temporary', label: 'Temporary' },
]

export function useEmployees() {
  const [employees, setEmployees] = useState<EmployeeProfile[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [designations, setDesignations] = useState<Designation[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])
  const [orgChart, setOrgChart] = useState<OrgChartNode[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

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
      // Handle both array and paginated response formats
      const empArray = Array.isArray(employeesData) ? employeesData : (employeesData as unknown as { results: EmployeeProfile[] }).results || []
      const deptArray = Array.isArray(departmentsData) ? departmentsData : (departmentsData as unknown as { results: Department[] }).results || []
      const desgArray = Array.isArray(designationsData) ? designationsData : (designationsData as unknown as { results: Designation[] }).results || []
      setEmployees(empArray)
      setDepartments(deptArray)
      setDesignations(desgArray)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }, [departmentFilter, statusFilter, search])

  const fetchAvailableUsers = useCallback(async () => {
    try {
      const response = await authService.getUsers({ page: 1, page_size: 1000 })
      const usersData = Array.isArray(response) ? response : (response.results || [])
      setUsers(usersData)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }, [])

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

  const createEmployee = async (formData: EmployeeFormData) => {
    if (!formData.user_id || !formData.employee_code || !formData.joining_date) {
      toast.error('Please fill in required fields')
      return false
    }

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
    await fetchData()
    return true
  }

  const updateEmployee = async (employeeId: string, formData: EmployeeFormData) => {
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
    await employeeApi.update(employeeId, payload)
    toast.success('Employee profile updated successfully')
    await fetchData()
    return true
  }

  const deleteEmployee = async (employeeId: string) => {
    await employeeApi.delete(employeeId)
    toast.success('Employee profile deleted successfully')
    await fetchData()
    return true
  }

  // Get status color
  const getStatusColor = (status: EmploymentStatus) => {
    const statusInfo = EMPLOYMENT_STATUSES.find(s => s.value === status)
    return statusInfo?.color || 'bg-gray-100 text-gray-700'
  }

  // Get status label
  const getStatusLabel = (status: EmploymentStatus) => {
    return EMPLOYMENT_STATUSES.find(s => s.value === status)?.label || status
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

  // Populate form from employee
  const populateFormFromEmployee = (employee: EmployeeProfile): EmployeeFormData => ({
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

  return {
    // Data
    employees,
    filteredEmployees,
    departments,
    designations,
    users,
    orgChart,
    stats,
    isLoading,
    // Filters
    search,
    setSearch,
    departmentFilter,
    setDepartmentFilter,
    statusFilter,
    setStatusFilter,
    // Actions
    refresh: fetchData,
    fetchAvailableUsers,
    fetchOrgChart,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    // Helpers
    getStatusColor,
    getStatusLabel,
    populateFormFromEmployee,
  }
}
