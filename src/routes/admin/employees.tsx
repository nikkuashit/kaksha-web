/**
 * Admin Employee Management Page
 * Full CRUD interface for managing employee profiles, hierarchy, and assignments
 * Refactored to use shared components and custom hooks
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { SavedViewsMenu } from '../../components/common/SavedViewsMenu'
import { activeFilters, useFilterUrlSync } from '../../hooks/useFilterUrlSync'
import { Users, Check, Calendar, Building2, UserCog, Network } from 'lucide-react'
import {
  PageHeader,
  TabNav,
  StatsCard,
  StatsGrid,
  DataTable,
  SearchBar,
  SelectField,
  ConfirmDialog,
  RefreshButton,
  AddButton,
  EditButton,
  DeleteButton,
  type Column,
} from '../../components/shared'
import { EmployeeModal, OrgChartView } from '../../components/admin/employees'
import {
  useEmployees,
  getDefaultEmployeeForm,
  EMPLOYMENT_STATUSES,
  type EmployeeFormData,
} from '../../hooks/useEmployees'
import type { EmployeeProfile } from '../../types/hr.types'

const FILTER_KEYS = ['search', 'department', 'status'] as const
type FilterSearch = Partial<Record<(typeof FILTER_KEYS)[number], string>>

export const Route = createFileRoute('/admin/employees')({
  component: EmployeesManager,
  // The staff list's filters live in the address (shareable, and what a saved view stores)
  validateSearch: (search: Record<string, unknown>): FilterSearch =>
    Object.fromEntries(FILTER_KEYS.map((k) => [k, typeof search[k] === 'string' && search[k] ? search[k] : undefined])) as FilterSearch,
})

type Tab = 'list' | 'hierarchy'

function EmployeesManager() {
  const [activeTab, setActiveTab] = useState<Tab>('list')

  // Use custom hook for data management
  const {
    employees,
    filteredEmployees,
    departments,
    designations,
    users,
    orgChart,
    stats,
    isLoading,
    search,
    setSearch,
    departmentFilter,
    setDepartmentFilter,
    statusFilter,
    setStatusFilter,
    refresh,
    fetchAvailableUsers,
    fetchOrgChart,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    getStatusColor,
    getStatusLabel,
    populateFormFromEmployee,
  } = useEmployees()

  const filterValues = { search, department: departmentFilter, status: statusFilter }
  const applyFilters = (next: Record<(typeof FILTER_KEYS)[number], string>) => {
    setSearch(next.search ?? '')
    setDepartmentFilter(next.department ?? '')
    setStatusFilter(next.status ?? '')
  }
  useFilterUrlSync(FILTER_KEYS, filterValues, applyFilters)

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProfile | null>(null)
  const [editFormData, setEditFormData] = useState<EmployeeFormData | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch org chart when switching to hierarchy tab
  useEffect(() => {
    if (activeTab === 'hierarchy') {
      fetchOrgChart()
    }
  }, [activeTab, fetchOrgChart])

  // Handlers
  const openCreateModal = () => {
    fetchAvailableUsers()
    setIsCreateModalOpen(true)
  }

  const openEditModal = (employee: EmployeeProfile) => {
    setSelectedEmployee(employee)
    setEditFormData(populateFormFromEmployee(employee))
    setIsEditModalOpen(true)
  }

  const openDeleteDialog = (employee: EmployeeProfile) => {
    setSelectedEmployee(employee)
    setIsDeleteDialogOpen(true)
  }

  const handleCreate = async (formData: EmployeeFormData) => {
    try {
      return await createEmployee(formData)
    } catch (error) {
      console.error('Failed to create employee:', error)
      return false
    }
  }

  const handleUpdate = async (formData: EmployeeFormData) => {
    if (!selectedEmployee) return false
    try {
      const success = await updateEmployee(selectedEmployee.id, formData)
      if (success) {
        setSelectedEmployee(null)
        setEditFormData(null)
      }
      return success
    } catch (error) {
      console.error('Failed to update employee:', error)
      return false
    }
  }

  const handleDelete = async () => {
    if (!selectedEmployee) return
    setIsDeleting(true)
    try {
      await deleteEmployee(selectedEmployee.id)
      setIsDeleteDialogOpen(false)
      setSelectedEmployee(null)
    } catch (error) {
      console.error('Failed to delete employee:', error)
      // Toast is handled in the useEmployees hook
    } finally {
      setIsDeleting(false)
    }
  }

  // Table columns
  const columns: Column<EmployeeProfile>[] = [
    {
      key: 'employee',
      header: 'Employee',
      render: (employee) => (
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
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (employee) => (
        <p className="text-sm">{employee.department_name || '-'}</p>
      ),
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (employee) => (
        <p className="text-sm">{employee.designation_name || '-'}</p>
      ),
    },
    {
      key: 'reports_to',
      header: 'Reports To',
      render: (employee) => (
        <p className="text-sm">{employee.reports_to_name || '-'}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (employee) => (
        <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${getStatusColor(employee.employment_status)}`}>
          {getStatusLabel(employee.employment_status)}
        </span>
      ),
    },
    {
      key: 'tenure',
      header: 'Tenure',
      render: (employee) => (
        <p className="text-sm">
          {employee.tenure_years > 0
            ? `${employee.tenure_years}y ${employee.tenure_months % 12}m`
            : `${employee.tenure_months}m`}
        </p>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (employee) => (
        <div className="flex items-center justify-end gap-2">
          <EditButton onClick={() => openEditModal(employee)} />
          <DeleteButton onClick={() => openDeleteDialog(employee)} />
        </div>
      ),
    },
  ]

  const tabs = [
    { id: 'list', label: 'Employee List', icon: UserCog },
    { id: 'hierarchy', label: 'Organization Hierarchy', icon: Network },
  ]

  const departmentOptions = [
    { value: '', label: 'All Departments' },
    ...departments.map((dept) => ({ value: dept.id, label: dept.name })),
  ]

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    ...EMPLOYMENT_STATUSES.map((status) => ({ value: status.value, label: status.label })),
  ]

  return (
    <AdminLayout width="wide">
      <div className="space-y-6">
        <PageHeader
          title="Employees"
          description="Manage employee profiles, reporting structure, and assignments"
        >
          <RefreshButton onClick={refresh} isLoading={isLoading} />
          <SavedViewsMenu screen="employees" current={activeFilters(FILTER_KEYS, filterValues)}
            onApply={(p) => applyFilters({ search: p.search ?? '', department: p.department ?? '', status: p.status ?? '' })} />
          <AddButton onClick={openCreateModal}>Add Employee</AddButton>
        </PageHeader>

        {/* Stats Cards */}
        <StatsGrid columns={4}>
          <StatsCard
            icon={Users}
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            value={stats.total}
            label="Total Employees"
          />
          <StatsCard
            icon={Check}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            value={stats.active}
            label="Active"
          />
          <StatsCard
            icon={Calendar}
            iconBgColor="bg-yellow-100"
            iconColor="text-yellow-600"
            value={stats.onLeave}
            label="On Leave"
          />
          <StatsCard
            icon={Building2}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            value={stats.departmentHeads}
            label="Dept. Heads"
          />
        </StatsGrid>

        <TabNav
          tabs={tabs}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as Tab)}
        />

        {/* Tab Content */}
        {activeTab === 'list' ? (
          <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by name, code, or email..."
                  className="flex-1"
                />
                <SelectField
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  options={departmentOptions}
                  containerClassName="w-48"
                />
                <SelectField
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={statusOptions}
                  containerClassName="w-40"
                />
              </div>
            </div>

            <DataTable
              columns={columns}
              data={filteredEmployees}
              keyExtractor={(employee) => employee.id}
              isLoading={isLoading}
              loadingMessage="Loading employees..."
              emptyIcon={Users}
              emptyMessage="No employees found"
            />
          </div>
        ) : (
          <OrgChartView orgChart={orgChart} />
        )}
      </div>

      {/* Create Modal */}
      <EmployeeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreate}
        mode="create"
        departments={departments}
        designations={designations}
        employees={employees}
        users={users}
      />

      {/* Edit Modal */}
      <EmployeeModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setSelectedEmployee(null)
          setEditFormData(null)
        }}
        onSubmit={handleUpdate}
        mode="edit"
        employee={selectedEmployee}
        departments={departments}
        designations={designations}
        employees={employees}
        users={users}
        initialFormData={editFormData || undefined}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false)
          setSelectedEmployee(null)
        }}
        onConfirm={handleDelete}
        title="Delete Employee Profile"
        message={
          <>
            Are you sure you want to delete the employee profile for{' '}
            <strong>{selectedEmployee?.name}</strong>? This will remove their HR record
            but keep their user account.
            {selectedEmployee && selectedEmployee.subordinate_count > 0 && (
              <div className="mt-3 p-3 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
                This employee has {selectedEmployee.subordinate_count} subordinate(s).
                Their reporting structure will need to be updated.
              </div>
            )}
          </>
        }
        confirmText="Delete"
        isLoading={isDeleting}
        variant="danger"
      />
    </AdminLayout>
  )
}
