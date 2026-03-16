/**
 * Admin Leave Policies Management Page
 * Full CRUD interface for managing leave types and policies
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Plus, RefreshCw, ClipboardList, Edit, Trash2, Search, X, Calendar } from 'lucide-react'
import { leaveTypeApi, leavePolicyApi, designationApi } from '../../services/api/hrApi'
import type {
  LeaveType,
  LeaveTypeCreatePayload,
  LeavePolicy,
  LeavePolicyCreatePayload,
  Designation,
  ProrationMethod,
  CarryforwardType,
  AccrualType,
} from '../../types/hr.types'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/leave-policies')({
  component: LeavePoliciesManager,
})

const PRORATION_METHODS: { value: ProrationMethod; label: string }[] = [
  { value: 'none', label: 'No Proration' },
  { value: 'monthly', label: 'Monthly Proration' },
  { value: 'quarterly', label: 'Quarterly Proration' },
]

const CARRYFORWARD_TYPES: { value: CarryforwardType; label: string }[] = [
  { value: 'none', label: 'No Carryforward' },
  { value: 'full', label: 'Full Carryforward' },
  { value: 'partial', label: 'Partial (Limited)' },
  { value: 'encashment', label: 'Encashment' },
]

const ACCRUAL_TYPES: { value: AccrualType; label: string }[] = [
  { value: 'yearly', label: 'Credit at Year Start' },
  { value: 'monthly', label: 'Credit Monthly' },
  { value: 'quarterly', label: 'Credit Quarterly' },
]

type Tab = 'leave-types' | 'policies'

function LeavePoliciesManager() {
  const [activeTab, setActiveTab] = useState<Tab>('leave-types')

  // Leave Types State
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [isLoadingTypes, setIsLoadingTypes] = useState(true)
  const [typeSearch, setTypeSearch] = useState('')
  const [selectedLeaveType, setSelectedLeaveType] = useState<LeaveType | null>(null)
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false)
  const [isTypeEditMode, setIsTypeEditMode] = useState(false)
  const [isTypeDeleteDialogOpen, setIsTypeDeleteDialogOpen] = useState(false)

  // Leave Policies State
  const [policies, setPolicies] = useState<LeavePolicy[]>([])
  const [isLoadingPolicies, setIsLoadingPolicies] = useState(true)
  const [policySearch, setPolicySearch] = useState('')
  const [selectedPolicy, setSelectedPolicy] = useState<LeavePolicy | null>(null)
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false)
  const [isPolicyEditMode, setIsPolicyEditMode] = useState(false)
  const [isPolicyDeleteDialogOpen, setIsPolicyDeleteDialogOpen] = useState(false)

  // Designations for policy assignment
  const [designations, setDesignations] = useState<Designation[]>([])

  // Form states
  const [typeForm, setTypeForm] = useState<LeaveTypeCreatePayload>({
    name: '',
    code: '',
    description: '',
    is_paid: true,
    requires_document: false,
    min_days_notice: 1,
    max_consecutive_days: null,
    applicable_gender: 'all',
    color: '#3B82F6',
    display_order: 1,
    is_active: true,
  })

  const [policyForm, setPolicyForm] = useState<LeavePolicyCreatePayload>({
    name: '',
    leave_type: '',
    applicable_to_all: true,
    applicable_designations: [],
    annual_quota: 12,
    proration_method: 'monthly',
    accrual_type: 'yearly',
    carryforward_type: 'partial',
    max_carryforward_days: 5,
    carryforward_expiry_months: 3,
    allow_encashment: false,
    min_balance_for_encashment: null,
    max_encashment_days: null,
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: null,
    is_active: true,
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch leave types
  const fetchLeaveTypes = useCallback(async () => {
    setIsLoadingTypes(true)
    try {
      const params = typeSearch ? { search: typeSearch } : undefined
      const data = await leaveTypeApi.getAll(params)
      setLeaveTypes(data)
    } catch (err) {
      console.error('Failed to fetch leave types:', err)
      setError('Failed to load leave types')
    } finally {
      setIsLoadingTypes(false)
    }
  }, [typeSearch])

  // Fetch policies
  const fetchPolicies = useCallback(async () => {
    setIsLoadingPolicies(true)
    try {
      const params = policySearch ? { search: policySearch } : undefined
      const data = await leavePolicyApi.getAll(params)
      setPolicies(data)
    } catch (err) {
      console.error('Failed to fetch policies:', err)
      setError('Failed to load leave policies')
    } finally {
      setIsLoadingPolicies(false)
    }
  }, [policySearch])

  // Fetch designations
  const fetchDesignations = useCallback(async () => {
    try {
      const data = await designationApi.getAll()
      setDesignations(data)
    } catch (err) {
      console.error('Failed to fetch designations:', err)
    }
  }, [])

  useEffect(() => {
    fetchLeaveTypes()
    fetchPolicies()
    fetchDesignations()
  }, [fetchLeaveTypes, fetchPolicies, fetchDesignations])

  // Leave Type handlers
  const openTypeModal = (type?: LeaveType) => {
    if (type) {
      setSelectedLeaveType(type)
      setTypeForm({
        name: type.name,
        code: type.code,
        description: type.description,
        is_paid: type.is_paid,
        requires_document: type.requires_document,
        min_days_notice: type.min_days_notice,
        max_consecutive_days: type.max_consecutive_days,
        applicable_gender: type.applicable_gender,
        color: type.color,
        display_order: type.display_order,
        is_active: type.is_active,
      })
      setIsTypeEditMode(true)
    } else {
      setSelectedLeaveType(null)
      setTypeForm({
        name: '',
        code: '',
        description: '',
        is_paid: true,
        requires_document: false,
        min_days_notice: 1,
        max_consecutive_days: null,
        applicable_gender: 'all',
        color: '#3B82F6',
        display_order: leaveTypes.length + 1,
        is_active: true,
      })
      setIsTypeEditMode(false)
    }
    setIsTypeModalOpen(true)
  }

  const handleTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (isTypeEditMode && selectedLeaveType) {
        await leaveTypeApi.update(selectedLeaveType.id, typeForm)
        toast.success('Leave type updated successfully')
      } else {
        await leaveTypeApi.create(typeForm)
        toast.success('Leave type created successfully')
      }
      setIsTypeModalOpen(false)
      fetchLeaveTypes()
    } catch (err) {
      console.error('Failed to save leave type:', err)
      toast.error('Failed to save leave type')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTypeDelete = async () => {
    if (!selectedLeaveType) {return}
    setIsSubmitting(true)
    try {
      await leaveTypeApi.delete(selectedLeaveType.id)
      toast.success('Leave type deleted successfully')
      setIsTypeDeleteDialogOpen(false)
      setSelectedLeaveType(null)
      fetchLeaveTypes()
    } catch (err) {
      console.error('Failed to delete leave type:', err)
      toast.error('Failed to delete leave type. It may have policies associated.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Policy handlers
  const openPolicyModal = (policy?: LeavePolicy) => {
    if (policy) {
      setSelectedPolicy(policy)
      setPolicyForm({
        name: policy.name,
        leave_type: policy.leave_type,
        applicable_to_all: policy.applicable_to_all,
        applicable_designations: policy.applicable_designations,
        annual_quota: policy.annual_quota,
        proration_method: policy.proration_method,
        accrual_type: policy.accrual_type,
        carryforward_type: policy.carryforward_type,
        max_carryforward_days: policy.max_carryforward_days,
        carryforward_expiry_months: policy.carryforward_expiry_months,
        allow_encashment: policy.allow_encashment,
        min_balance_for_encashment: policy.min_balance_for_encashment,
        max_encashment_days: policy.max_encashment_days,
        effective_from: policy.effective_from,
        effective_to: policy.effective_to,
        is_active: policy.is_active,
      })
      setIsPolicyEditMode(true)
    } else {
      setSelectedPolicy(null)
      setPolicyForm({
        name: '',
        leave_type: leaveTypes[0]?.id || '',
        applicable_to_all: true,
        applicable_designations: [],
        annual_quota: 12,
        proration_method: 'monthly',
        accrual_type: 'yearly',
        carryforward_type: 'partial',
        max_carryforward_days: 5,
        carryforward_expiry_months: 3,
        allow_encashment: false,
        min_balance_for_encashment: null,
        max_encashment_days: null,
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: null,
        is_active: true,
      })
      setIsPolicyEditMode(false)
    }
    setIsPolicyModalOpen(true)
  }

  const handlePolicySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (isPolicyEditMode && selectedPolicy) {
        await leavePolicyApi.update(selectedPolicy.id, policyForm)
        toast.success('Policy updated successfully')
      } else {
        await leavePolicyApi.create(policyForm)
        toast.success('Policy created successfully')
      }
      setIsPolicyModalOpen(false)
      fetchPolicies()
    } catch (err) {
      console.error('Failed to save policy:', err)
      toast.error('Failed to save policy')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePolicyDelete = async () => {
    if (!selectedPolicy) {return}
    setIsSubmitting(true)
    try {
      await leavePolicyApi.delete(selectedPolicy.id)
      toast.success('Policy deleted successfully')
      setIsPolicyDeleteDialogOpen(false)
      setSelectedPolicy(null)
      fetchPolicies()
    } catch (err) {
      console.error('Failed to delete policy:', err)
      toast.error('Failed to delete policy')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Leave Policies</h1>
            <p className="text-muted-foreground">
              Configure leave types and policies for your organization
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-border">
          <nav className="flex gap-4" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('leave-types')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'leave-types'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Leave Types ({leaveTypes.length})
            </button>
            <button
              onClick={() => setActiveTab('policies')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'policies'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Policies ({policies.length})
            </button>
          </nav>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Leave Types Tab */}
        {activeTab === 'leave-types' && (
          <div className="space-y-4">
            {/* Search and Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 max-w-sm">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search leave types..."
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={fetchLeaveTypes}
                  disabled={isLoadingTypes}
                  className="p-2.5 hover:bg-muted rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoadingTypes ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => openTypeModal()}
                  className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Leave Type
                </button>
              </div>
            </div>

            {/* Leave Types Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {isLoadingTypes ? (
                <div className="col-span-full flex items-center justify-center py-12">
                  <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : leaveTypes.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-sm text-muted-foreground">No leave types found</p>
                  <button
                    onClick={() => openTypeModal()}
                    className="mt-4 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90"
                  >
                    Create First Leave Type
                  </button>
                </div>
              ) : (
                leaveTypes.map((type) => (
                  <div
                    key={type.id}
                    className="bg-white rounded-lg border border-border p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: type.color }}
                        />
                        <div>
                          <h3 className="font-medium text-foreground">{type.name}</h3>
                          <p className="text-xs text-muted-foreground">{type.code}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openTypeModal(type)}
                          className="p-1.5 hover:bg-muted rounded transition-colors"
                        >
                          <Edit className="w-4 h-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedLeaveType(type)
                            setIsTypeDeleteDialogOpen(true)
                          }}
                          className="p-1.5 hover:bg-destructive/10 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </button>
                      </div>
                    </div>
                    {type.description && (
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{type.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded ${type.is_paid ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {type.is_paid ? 'Paid' : 'Unpaid'}
                      </span>
                      {type.requires_document && (
                        <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-800">
                          Document Required
                        </span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded ${type.is_active ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {type.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Policies Tab */}
        {activeTab === 'policies' && (
          <div className="space-y-4">
            {/* Search and Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 max-w-sm">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search policies..."
                    value={policySearch}
                    onChange={(e) => setPolicySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={fetchPolicies}
                  disabled={isLoadingPolicies}
                  className="p-2.5 hover:bg-muted rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoadingPolicies ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => openPolicyModal()}
                  disabled={leaveTypes.length === 0}
                  className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5" />
                  Add Policy
                </button>
              </div>
            </div>

            {leaveTypes.length === 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800">
                  You need to create leave types before you can create policies.
                </p>
              </div>
            )}

            {/* Policies Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Policy</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Leave Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Annual Quota</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Proration</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Carryforward</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Applicable To</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {isLoadingPolicies ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                        </td>
                      </tr>
                    ) : policies.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center">
                          <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground/50" />
                          <p className="mt-2 text-sm text-muted-foreground">No policies found</p>
                        </td>
                      </tr>
                    ) : (
                      policies.map((policy) => (
                        <tr key={policy.id} className="hover:bg-muted/30">
                          <td className="px-4 py-4">
                            <p className="font-medium text-foreground">{policy.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Effective: {new Date(policy.effective_from).toLocaleDateString()}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: leaveTypes.find(t => t.id === policy.leave_type)?.color || '#888' }}
                              />
                              {policy.leave_type_name}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="font-medium">{policy.annual_quota}</span>
                            <span className="text-muted-foreground"> days</span>
                          </td>
                          <td className="px-4 py-4 text-sm">
                            {PRORATION_METHODS.find(m => m.value === policy.proration_method)?.label}
                          </td>
                          <td className="px-4 py-4 text-sm">
                            {CARRYFORWARD_TYPES.find(t => t.value === policy.carryforward_type)?.label}
                            {policy.max_carryforward_days && (
                              <span className="text-muted-foreground"> ({policy.max_carryforward_days} days max)</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-sm">
                            {policy.applicable_to_all ? (
                              <span className="text-green-600">All Employees</span>
                            ) : (
                              <span>{policy.applicable_designation_names?.join(', ') || 'Selected'}</span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              policy.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {policy.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openPolicyModal(policy)}
                                className="p-2 hover:bg-muted rounded-lg transition-colors"
                              >
                                <Edit className="w-4 h-4 text-muted-foreground" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedPolicy(policy)
                                  setIsPolicyDeleteDialogOpen(true)
                                }}
                                className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Leave Type Modal */}
        {isTypeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={() => setIsTypeModalOpen(false)} />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isTypeEditMode ? 'Edit Leave Type' : 'Create Leave Type'}
                </h2>
                <button onClick={() => setIsTypeModalOpen(false)} className="p-2 hover:bg-muted rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleTypeSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1.5">Name *</label>
                    <input
                      type="text"
                      value={typeForm.name}
                      onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Code *</label>
                    <input
                      type="text"
                      value={typeForm.code}
                      onChange={(e) => setTypeForm({ ...typeForm, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Color</label>
                    <input
                      type="color"
                      value={typeForm.color}
                      onChange={(e) => setTypeForm({ ...typeForm, color: e.target.value })}
                      className="w-full h-10 px-1 py-1 border border-border rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Description</label>
                  <textarea
                    value={typeForm.description || ''}
                    onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Min Notice (days)</label>
                    <input
                      type="number"
                      min={0}
                      value={typeForm.min_days_notice}
                      onChange={(e) => setTypeForm({ ...typeForm, min_days_notice: parseInt(e.target.value, 10) || 0 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Max Consecutive Days</label>
                    <input
                      type="number"
                      min={1}
                      value={typeForm.max_consecutive_days || ''}
                      onChange={(e) => setTypeForm({ ...typeForm, max_consecutive_days: e.target.value ? parseInt(e.target.value, 10) : null })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      placeholder="No limit"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Applicable Gender</label>
                  <select
                    value={typeForm.applicable_gender}
                    onChange={(e) => setTypeForm({ ...typeForm, applicable_gender: e.target.value as 'all' | 'male' | 'female' })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                  >
                    <option value="all">All</option>
                    <option value="male">Male Only</option>
                    <option value="female">Female Only</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={typeForm.is_paid}
                      onChange={(e) => setTypeForm({ ...typeForm, is_paid: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Paid Leave</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={typeForm.requires_document}
                      onChange={(e) => setTypeForm({ ...typeForm, requires_document: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Requires Document</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={typeForm.is_active}
                      onChange={(e) => setTypeForm({ ...typeForm, is_active: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Active</span>
                  </label>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsTypeModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : isTypeEditMode ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Policy Modal */}
        {isPolicyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={() => setIsPolicyModalOpen(false)} />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {isPolicyEditMode ? 'Edit Policy' : 'Create Policy'}
                </h2>
                <button onClick={() => setIsPolicyModalOpen(false)} className="p-2 hover:bg-muted rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handlePolicySubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1.5">Policy Name *</label>
                    <input
                      type="text"
                      value={policyForm.name}
                      onChange={(e) => setPolicyForm({ ...policyForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      placeholder="e.g., Casual Leave Policy 2024"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Leave Type *</label>
                    <select
                      value={policyForm.leave_type}
                      onChange={(e) => setPolicyForm({ ...policyForm, leave_type: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      required
                    >
                      <option value="">Select leave type</option>
                      {leaveTypes.map(type => (
                        <option key={type.id} value={type.id}>{type.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Annual Quota (days) *</label>
                    <input
                      type="number"
                      min={0}
                      value={policyForm.annual_quota}
                      onChange={(e) => setPolicyForm({ ...policyForm, annual_quota: parseInt(e.target.value, 10) || 0 })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg space-y-4">
                  <h3 className="text-sm font-medium text-foreground">Proration & Accrual</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Proration Method</label>
                      <select
                        value={policyForm.proration_method}
                        onChange={(e) => setPolicyForm({ ...policyForm, proration_method: e.target.value as ProrationMethod })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white"
                      >
                        {PRORATION_METHODS.map(m => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Accrual Type</label>
                      <select
                        value={policyForm.accrual_type}
                        onChange={(e) => setPolicyForm({ ...policyForm, accrual_type: e.target.value as AccrualType })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white"
                      >
                        {ACCRUAL_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg space-y-4">
                  <h3 className="text-sm font-medium text-foreground">Carryforward</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Carryforward Type</label>
                      <select
                        value={policyForm.carryforward_type}
                        onChange={(e) => setPolicyForm({ ...policyForm, carryforward_type: e.target.value as CarryforwardType })}
                        className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white"
                      >
                        {CARRYFORWARD_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    {(policyForm.carryforward_type === 'partial' || policyForm.carryforward_type === 'encashment') && (
                      <>
                        <div>
                          <label className="block text-sm font-medium mb-1.5">Max Days</label>
                          <input
                            type="number"
                            min={0}
                            value={policyForm.max_carryforward_days || ''}
                            onChange={(e) => setPolicyForm({ ...policyForm, max_carryforward_days: e.target.value ? parseInt(e.target.value, 10) : null })}
                            className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1.5">Expiry (months)</label>
                          <input
                            type="number"
                            min={0}
                            value={policyForm.carryforward_expiry_months || ''}
                            onChange={(e) => setPolicyForm({ ...policyForm, carryforward_expiry_months: e.target.value ? parseInt(e.target.value, 10) : null })}
                            className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg space-y-4">
                  <h3 className="text-sm font-medium text-foreground">Applicability</h3>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={policyForm.applicable_to_all}
                      onChange={(e) => setPolicyForm({ ...policyForm, applicable_to_all: e.target.checked, applicable_designations: [] })}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Applicable to all employees</span>
                  </label>
                  {!policyForm.applicable_to_all && (
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Select Designations</label>
                      <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                        {designations.map(d => (
                          <label key={d.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={policyForm.applicable_designations?.includes(d.id) || false}
                              onChange={(e) => {
                                const current = policyForm.applicable_designations || []
                                if (e.target.checked) {
                                  setPolicyForm({ ...policyForm, applicable_designations: [...current, d.id] })
                                } else {
                                  setPolicyForm({ ...policyForm, applicable_designations: current.filter(id => id !== d.id) })
                                }
                              }}
                              className="w-4 h-4"
                            />
                            <span className="text-sm">{d.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Effective From *</label>
                    <input
                      type="date"
                      value={policyForm.effective_from}
                      onChange={(e) => setPolicyForm({ ...policyForm, effective_from: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Effective To</label>
                    <input
                      type="date"
                      value={policyForm.effective_to || ''}
                      onChange={(e) => setPolicyForm({ ...policyForm, effective_to: e.target.value || null })}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={policyForm.is_active}
                    onChange={(e) => setPolicyForm({ ...policyForm, is_active: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Active</span>
                </label>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsPolicyModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : isPolicyEditMode ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Dialogs */}
        {isTypeDeleteDialogOpen && selectedLeaveType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={() => setIsTypeDeleteDialogOpen(false)} />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Leave Type</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedLeaveType.name}"? This cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsTypeDeleteDialogOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTypeDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm font-medium bg-destructive text-white rounded-lg hover:bg-destructive/90 disabled:opacity-50"
                >
                  {isSubmitting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {isPolicyDeleteDialogOpen && selectedPolicy && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={() => setIsPolicyDeleteDialogOpen(false)} />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
              <h2 className="text-xl font-bold text-foreground mb-2">Delete Policy</h2>
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete "{selectedPolicy.name}"? This cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setIsPolicyDeleteDialogOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePolicyDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm font-medium bg-destructive text-white rounded-lg hover:bg-destructive/90 disabled:opacity-50"
                >
                  {isSubmitting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
