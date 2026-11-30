/**
 * Staff Leave Management Page
 * View leave balances, request new leaves, and track request status
 * Refactored to use shared components and custom hooks
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  Plus,
  CalendarDays,
  FileText,
  CheckCircle2,
  Clock,
  Send,
  Trash2,
  XCircle,
  Eye,
  Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '../../services/api/hrApi'
import {
  PageHeader,
  TabNav,
  StatsCard,
  StatsGrid,
  DataTable,
  SelectField,
  StatusBadge,
  RefreshButton,
  AddButton,
  IconButton,
  EmptyState,
  type Column,
} from '../../components/shared'
import { LeaveRequestModal, LeaveRequestDetailModal } from '../../components/staff/leave'
import {
  useStaffLeave,
  formatLeaveDate,
  LEAVE_STATUS_CONFIG,
} from '../../hooks/useStaffLeave'
import type { LeaveRequest, LeaveRequestDetail, LeaveRequestStatus } from '../../types/hr.types'

export const Route = createFileRoute('/staff/leave')({
  component: StaffLeaveManager,
})

type Tab = 'balances' | 'requests'

function StaffLeaveManager() {
  const [activeTab, setActiveTab] = useState<Tab>('balances')

  // Use custom hook for data management
  const {
    balanceSummary,
    myRequests,
    leaveTypes,
    isLoading,
    yearFilter,
    setYearFilter,
    statusFilter,
    setStatusFilter,
    refresh,
    createRequest,
    submitDraft,
    cancelRequest,
    deleteDraft,
    getRequestDetail,
    getLeaveTypeInfo,
  } = useStaffLeave()

  // Modal states
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestDetail | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  // Year options
  const currentYear = new Date().getFullYear()
  const yearOptions = [
    { value: currentYear - 1, label: `${currentYear - 1}` },
    { value: currentYear, label: `${currentYear}` },
    { value: currentYear + 1, label: `${currentYear + 1}` },
  ]

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    ...Object.entries(LEAVE_STATUS_CONFIG).map(([value, config]) => ({
      value,
      label: config.label,
    })),
  ]

  // Handlers
  const openDetailModal = async (request: LeaveRequest) => {
    setIsDetailModalOpen(true)
    setIsLoadingDetail(true)
    try {
      const detail = await getRequestDetail(request.id)
      setSelectedRequest(detail)
    } catch (error) {
      console.error('Failed to fetch request details:', error)
      toast.error(getApiErrorMessage(error, 'Failed to load request details'))
      setIsDetailModalOpen(false)
    } finally {
      setIsLoadingDetail(false)
    }
  }

  const handleSubmitDraft = async (requestId: string) => {
    try {
      await submitDraft(requestId)
      setIsDetailModalOpen(false)
      setSelectedRequest(null)
    } catch (error) {
      console.error('Failed to submit:', error)
      toast.error(getApiErrorMessage(error, 'Failed to submit leave request'))
    }
  }

  const handleCancel = async (requestId: string) => {
    try {
      await cancelRequest(requestId)
      setIsDetailModalOpen(false)
      setSelectedRequest(null)
    } catch (error) {
      console.error('Failed to cancel:', error)
      toast.error(getApiErrorMessage(error, 'Failed to cancel request'))
    }
  }

  const handleDelete = async (requestId: string) => {
    try {
      await deleteDraft(requestId)
    } catch (error) {
      console.error('Failed to delete:', error)
      toast.error(getApiErrorMessage(error, 'Failed to delete draft'))
    }
  }

  const handleDeleteFromDetail = async (requestId: string) => {
    try {
      await deleteDraft(requestId)
      setIsDetailModalOpen(false)
      setSelectedRequest(null)
    } catch (error) {
      console.error('Failed to delete:', error)
      toast.error(getApiErrorMessage(error, 'Failed to delete draft'))
    }
  }

  // Table columns
  const requestColumns: Column<LeaveRequest>[] = [
    {
      key: 'leave_type',
      header: 'Leave Type',
      render: (request) => (
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: request.leave_type_color }}
          />
          <span>{request.leave_type_name}</span>
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (request) => (
        <div className="text-sm">
          <p>{formatLeaveDate(request.start_date)}</p>
          {request.start_date !== request.end_date && (
            <p className="text-muted-foreground">to {formatLeaveDate(request.end_date)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'days',
      header: 'Days',
      render: (request) => <span className="font-medium">{request.total_days}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (request) => {
        const config = LEAVE_STATUS_CONFIG[request.status]
        return (
          <StatusBadge variant={config.variant}>
            {config.label}
          </StatusBadge>
        )
      },
    },
    {
      key: 'approver',
      header: 'Current Approver',
      render: (request) => (
        <p className="text-sm">{request.current_approver_name || '-'}</p>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (request) => (
        <div className="flex items-center justify-end gap-2">
          <IconButton
            icon={Eye}
            onClick={() => openDetailModal(request)}
            tooltip="View details"
          />
          {request.status === 'draft' && (
            <>
              <IconButton
                icon={Send}
                onClick={() => handleSubmitDraft(request.id)}
                tooltip="Submit for approval"
                className="hover:bg-emerald-100 text-emerald-600"
              />
              <IconButton
                icon={Trash2}
                onClick={() => handleDelete(request.id)}
                tooltip="Delete draft"
                variant="danger"
              />
            </>
          )}
          {request.status === 'pending' && (
            <IconButton
              icon={XCircle}
              onClick={() => handleCancel(request.id)}
              tooltip="Cancel request"
              variant="danger"
            />
          )}
        </div>
      ),
    },
  ]

  // Balance table columns
  const balanceColumns: Column<NonNullable<typeof balanceSummary>['balances'][0]>[] = [
    {
      key: 'leave_type',
      header: 'Leave Type',
      render: (balance) => (
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: balance.leave_type_color }}
          />
          <div>
            <p className="font-medium">{balance.leave_type_name}</p>
            <p className="text-xs text-muted-foreground">{balance.leave_type_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'opening',
      header: 'Opening',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (balance) => <span>{balance.opening_balance}</span>,
    },
    {
      key: 'credited',
      header: 'Credited',
      headerClassName: 'text-center',
      className: 'text-center text-emerald-600',
      render: (balance) => <span>+{Number(balance.annual_quota) + Number(balance.adjustment)}</span>,
    },
    {
      key: 'used',
      header: 'Used',
      headerClassName: 'text-center',
      className: 'text-center text-red-600',
      render: (balance) => <span>-{balance.used}</span>,
    },
    {
      key: 'pending',
      header: 'Pending',
      headerClassName: 'text-center',
      className: 'text-center text-yellow-600',
      render: (balance) => (
        <span>{balance.pending > 0 ? `-${balance.pending}` : '0'}</span>
      ),
    },
    {
      key: 'available',
      header: 'Available',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (balance) => (
        <span className={`font-bold ${
          balance.available_balance > 0 ? 'text-emerald-600' : 'text-red-600'
        }`}>
          {balance.available_balance}
        </span>
      ),
    },
  ]

  const tabs = [
    { id: 'balances', label: 'Leave Balances', icon: CalendarDays },
    { id: 'requests', label: 'My Requests', icon: FileText },
  ]

  return (
    <StaffLayout>
      <div className="space-y-6">
        <PageHeader
          title="Leave Management"
          description="View your leave balances and manage leave requests"
        >
          <SelectField
            value={yearFilter}
            onChange={(e) => setYearFilter(parseInt(e.target.value, 10))}
            options={yearOptions}
            containerClassName="w-28"
          />
          <RefreshButton onClick={refresh} isLoading={isLoading} />
          <AddButton
            onClick={() => setIsRequestModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            New Request
          </AddButton>
        </PageHeader>

        {/* Summary Cards */}
        {balanceSummary && (
          <StatsGrid columns={4}>
            <StatsCard
              icon={CalendarDays}
              iconBgColor="bg-emerald-100"
              iconColor="text-emerald-600"
              value={balanceSummary.total_available}
              label="Available Days"
            />
            <StatsCard
              icon={CheckCircle2}
              iconBgColor="bg-blue-100"
              iconColor="text-blue-600"
              value={balanceSummary.total_used}
              label="Used Days"
            />
            <StatsCard
              icon={Clock}
              iconBgColor="bg-yellow-100"
              iconColor="text-yellow-600"
              value={balanceSummary.total_pending}
              label="Pending Days"
            />
            <StatsCard
              icon={Calendar}
              iconBgColor="bg-purple-100"
              iconColor="text-purple-600"
              value={balanceSummary.year}
              label="Year"
            />
          </StatsGrid>
        )}

        <TabNav
          tabs={tabs}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as Tab)}
          accentColor="emerald"
        />

        {/* Tab Content */}
        {activeTab === 'balances' ? (
          <DataTable
            columns={balanceColumns}
            data={balanceSummary?.balances || []}
            keyExtractor={(balance) => balance.id}
            isLoading={isLoading}
            loadingMessage="Loading balances..."
            emptyIcon={CalendarDays}
            emptyMessage={`No leave balances found for ${yearFilter}`}
          />
        ) : (
          <div className="space-y-4">
            {/* Status Filter */}
            <div className="flex gap-4">
              <SelectField
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as LeaveRequestStatus | '')}
                options={statusOptions}
                containerClassName="w-48"
              />
            </div>

            <DataTable
              columns={requestColumns}
              data={myRequests}
              keyExtractor={(request) => request.id}
              isLoading={isLoading}
              loadingMessage="Loading requests..."
              emptyIcon={FileText}
              emptyMessage="No leave requests found"
              emptyAction={
                <AddButton
                  onClick={() => setIsRequestModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Create Request
                </AddButton>
              }
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <LeaveRequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmit={createRequest}
        leaveTypes={leaveTypes}
        getLeaveTypeInfo={getLeaveTypeInfo}
      />

      <LeaveRequestDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false)
          setSelectedRequest(null)
        }}
        request={selectedRequest}
        isLoading={isLoadingDetail}
        onSubmit={handleSubmitDraft}
        onCancel={handleCancel}
        onDelete={handleDeleteFromDetail}
      />
    </StaffLayout>
  )
}
