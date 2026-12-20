/**
 * Admin Leave Policies Management Page
 * Full CRUD interface for managing leave types and policies
 * Refactored to use shared components and custom hooks
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, Calendar, ClipboardList, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import {
  PageHeader,
  TabNav,
  SearchBar,
  DataTable,
  ConfirmDialog,
  AddButton,
  RefreshButton,
  EditButton,
  DeleteButton,
  StatusBadge,
  EmptyState,
  type Column,
} from '../../components/shared'
import { LeaveTypeModal, LeavePolicyModal, LeaveTypeCard } from '../../components/admin/leave'
import {
  useLeaveTypes,
  useLeavePolicies,
  useDesignations,
} from '../../hooks/useLeaveManagement'
import type { LeaveType, LeavePolicy, ProrationMethod, CarryforwardType } from '../../types/hr.types'

export const Route = createFileRoute('/admin/leave-policies')({
  component: LeavePoliciesManager,
})

const PRORATION_LABELS: Record<ProrationMethod, string> = {
  none: 'No Proration',
  monthly: 'Monthly Proration',
  quarterly: 'Quarterly Proration',
}

const CARRYFORWARD_LABELS: Record<CarryforwardType, string> = {
  none: 'No Carryforward',
  full: 'Full Carryforward',
  partial: 'Partial (Limited)',
  encashment: 'Encashment',
}

type Tab = 'leave-types' | 'policies'

function LeavePoliciesManager() {
  const [activeTab, setActiveTab] = useState<Tab>('leave-types')

  // Use custom hooks for data management
  const {
    leaveTypes,
    isLoading: isLoadingTypes,
    search: typeSearch,
    setSearch: setTypeSearch,
    refresh: refreshTypes,
    createLeaveType,
    updateLeaveType,
    deleteLeaveType,
  } = useLeaveTypes()

  const {
    policies,
    isLoading: isLoadingPolicies,
    search: policySearch,
    setSearch: setPolicySearch,
    refresh: refreshPolicies,
    createPolicy,
    updatePolicy,
    deletePolicy,
  } = useLeavePolicies()

  const { designations } = useDesignations()

  // Modal states
  const [selectedLeaveType, setSelectedLeaveType] = useState<LeaveType | null>(null)
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false)
  const [isTypeDeleteOpen, setIsTypeDeleteOpen] = useState(false)

  const [selectedPolicy, setSelectedPolicy] = useState<LeavePolicy | null>(null)
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false)
  const [isPolicyDeleteOpen, setIsPolicyDeleteOpen] = useState(false)

  const [isDeleting, setIsDeleting] = useState(false)

  // Leave Type handlers
  const openTypeModal = (type?: LeaveType) => {
    setSelectedLeaveType(type || null)
    setIsTypeModalOpen(true)
  }

  const handleTypeSubmit = async (data: Parameters<typeof createLeaveType>[0]) => {
    if (selectedLeaveType) {
      await updateLeaveType(selectedLeaveType.id, data)
    } else {
      await createLeaveType(data)
    }
  }

  const handleTypeDelete = async () => {
    if (!selectedLeaveType) return
    setIsDeleting(true)
    try {
      await deleteLeaveType(selectedLeaveType.id)
      setIsTypeDeleteOpen(false)
      setSelectedLeaveType(null)
    } catch {
      toast.error('Failed to delete leave type. It may have policies associated.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Policy handlers
  const openPolicyModal = (policy?: LeavePolicy) => {
    setSelectedPolicy(policy || null)
    setIsPolicyModalOpen(true)
  }

  const handlePolicySubmit = async (data: Parameters<typeof createPolicy>[0]) => {
    if (selectedPolicy) {
      await updatePolicy(selectedPolicy.id, data)
    } else {
      await createPolicy(data)
    }
  }

  const handlePolicyDelete = async () => {
    if (!selectedPolicy) return
    setIsDeleting(true)
    try {
      await deletePolicy(selectedPolicy.id)
      setIsPolicyDeleteOpen(false)
      setSelectedPolicy(null)
    } catch {
      toast.error('Failed to delete policy')
    } finally {
      setIsDeleting(false)
    }
  }

  // Policy table columns
  const policyColumns: Column<LeavePolicy>[] = [
    {
      key: 'name',
      header: 'Policy',
      render: (policy) => (
        <div>
          <p className="font-medium text-foreground">{policy.name}</p>
          <p className="text-xs text-muted-foreground">
            Effective: {new Date(policy.effective_from).toLocaleDateString(intlLocale())}
          </p>
        </div>
      ),
    },
    {
      key: 'leave_type',
      header: 'Leave Type',
      render: (policy) => (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: leaveTypes.find(t => t.id === policy.leave_type)?.color || '#888' }}
          />
          {policy.leave_type_name}
        </span>
      ),
    },
    {
      key: 'annual_quota',
      header: 'Annual Quota',
      render: (policy) => (
        <>
          <span className="font-medium">{policy.annual_quota}</span>
          <span className="text-muted-foreground"> days</span>
        </>
      ),
    },
    {
      key: 'proration',
      header: 'Proration',
      render: (policy) => <span className="text-sm">{PRORATION_LABELS[policy.proration_method]}</span>,
    },
    {
      key: 'carryforward',
      header: 'Carryforward',
      render: (policy) => (
        <span className="text-sm">
          {CARRYFORWARD_LABELS[policy.carryforward_type]}
          {policy.max_carryforward_days && (
            <span className="text-muted-foreground"> ({policy.max_carryforward_days} days max)</span>
          )}
        </span>
      ),
    },
    {
      key: 'applicable_to',
      header: 'Applicable To',
      render: (policy) => (
        <span className="text-sm">
          {policy.applicable_to_all ? (
            <span className="text-green-600">All Employees</span>
          ) : (
            <span>{policy.applicable_designation_names?.join(', ') || 'Selected'}</span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (policy) => (
        <StatusBadge variant={policy.is_active ? 'success' : 'default'}>
          {policy.is_active ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (policy) => (
        <div className="flex items-center justify-end gap-2">
          <EditButton onClick={() => openPolicyModal(policy)} />
          <DeleteButton
            onClick={() => {
              setSelectedPolicy(policy)
              setIsPolicyDeleteOpen(true)
            }}
          />
        </div>
      ),
    },
  ]

  const tabs = [
    { id: 'leave-types', label: 'Leave Types', count: leaveTypes.length },
    { id: 'policies', label: 'Policies', count: policies.length },
  ]

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <PageHeader
          title="Leave Policies"
          description="Configure leave types and policies for your organization"
        />

        <TabNav
          tabs={tabs}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as Tab)}
        />

        {/* Leave Types Tab */}
        {activeTab === 'leave-types' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <SearchBar
                value={typeSearch}
                onChange={setTypeSearch}
                placeholder="Search leave types..."
                className="flex-1 max-w-sm"
              />
              <div className="flex items-center gap-3">
                <RefreshButton onClick={refreshTypes} isLoading={isLoadingTypes} />
                <AddButton onClick={() => openTypeModal()}>Add Leave Type</AddButton>
              </div>
            </div>

            {isLoadingTypes ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : leaveTypes.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No leave types found"
                description="Create your first leave type to get started"
                action={
                  <AddButton onClick={() => openTypeModal()}>
                    Create First Leave Type
                  </AddButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {leaveTypes.map((type) => (
                  <LeaveTypeCard
                    key={type.id}
                    leaveType={type}
                    onEdit={openTypeModal}
                    onDelete={(t) => {
                      setSelectedLeaveType(t)
                      setIsTypeDeleteOpen(true)
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Policies Tab */}
        {activeTab === 'policies' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <SearchBar
                value={policySearch}
                onChange={setPolicySearch}
                placeholder="Search policies..."
                className="flex-1 max-w-sm"
              />
              <div className="flex items-center gap-3">
                <RefreshButton onClick={refreshPolicies} isLoading={isLoadingPolicies} />
                <AddButton
                  onClick={() => openPolicyModal()}
                  disabled={leaveTypes.length === 0}
                >
                  Add Policy
                </AddButton>
              </div>
            </div>

            {leaveTypes.length === 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800">
                  You need to create leave types before you can create policies.
                </p>
              </div>
            )}

            <DataTable
              columns={policyColumns}
              data={policies}
              keyExtractor={(policy) => policy.id}
              isLoading={isLoadingPolicies}
              emptyIcon={ClipboardList}
              emptyMessage="No policies found"
            />
          </div>
        )}

        {/* Modals */}
        <LeaveTypeModal
          isOpen={isTypeModalOpen}
          onClose={() => setIsTypeModalOpen(false)}
          onSubmit={handleTypeSubmit}
          leaveType={selectedLeaveType}
          existingCount={leaveTypes.length}
        />

        <LeavePolicyModal
          isOpen={isPolicyModalOpen}
          onClose={() => setIsPolicyModalOpen(false)}
          onSubmit={handlePolicySubmit}
          policy={selectedPolicy}
          leaveTypes={leaveTypes}
          designations={designations}
        />

        <ConfirmDialog
          isOpen={isTypeDeleteOpen}
          onClose={() => setIsTypeDeleteOpen(false)}
          onConfirm={handleTypeDelete}
          title="Delete Leave Type"
          message={`Are you sure you want to delete "${selectedLeaveType?.name}"? This cannot be undone.`}
          confirmText="Delete"
          isLoading={isDeleting}
        />

        <ConfirmDialog
          isOpen={isPolicyDeleteOpen}
          onClose={() => setIsPolicyDeleteOpen(false)}
          onConfirm={handlePolicyDelete}
          title="Delete Policy"
          message={`Are you sure you want to delete "${selectedPolicy?.name}"? This cannot be undone.`}
          confirmText="Delete"
          isLoading={isDeleting}
        />
      </div>
    </AdminLayout>
  )
}
