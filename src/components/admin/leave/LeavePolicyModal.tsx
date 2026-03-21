/**
 * LeavePolicyModal - Modal for creating/editing leave policies
 */

import { useState, useEffect } from 'react'
import { BaseModal, InputField, SelectField, CheckboxField, FormGrid, FormSection, Button } from '../../shared'
import type { LeavePolicy, LeavePolicyCreatePayload, LeaveType, Designation, ProrationMethod, AccrualType, CarryforwardType } from '../../../types/hr.types'
import { getDefaultPolicyForm, policyToForm } from '../../../hooks/useLeaveManagement'

interface LeavePolicyModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: LeavePolicyCreatePayload) => Promise<void>
  policy?: LeavePolicy | null
  leaveTypes: LeaveType[]
  designations: Designation[]
}

const PRORATION_OPTIONS = [
  { value: 'none', label: 'No Proration' },
  { value: 'monthly', label: 'Monthly Proration' },
  { value: 'quarterly', label: 'Quarterly Proration' },
]

const CARRYFORWARD_OPTIONS = [
  { value: 'none', label: 'No Carryforward' },
  { value: 'full', label: 'Full Carryforward' },
  { value: 'partial', label: 'Partial (Limited)' },
  { value: 'encashment', label: 'Encashment' },
]

const ACCRUAL_OPTIONS = [
  { value: 'yearly', label: 'Credit at Year Start' },
  { value: 'monthly', label: 'Credit Monthly' },
  { value: 'quarterly', label: 'Credit Quarterly' },
]

export function LeavePolicyModal({
  isOpen,
  onClose,
  onSubmit,
  policy,
  leaveTypes,
  designations,
}: LeavePolicyModalProps) {
  const isEditMode = !!policy
  const [form, setForm] = useState<LeavePolicyCreatePayload>(getDefaultPolicyForm())
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (policy) {
      setForm(policyToForm(policy))
    } else {
      setForm(getDefaultPolicyForm(leaveTypes[0]?.id || ''))
    }
  }, [policy, leaveTypes])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit(form)
      onClose()
    } catch (err) {
      console.error('Failed to save policy:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = <K extends keyof LeavePolicyCreatePayload>(
    field: K,
    value: LeavePolicyCreatePayload[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const showCarryforwardOptions = form.carryforward_type === 'partial' || form.carryforward_type === 'encashment'

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Policy' : 'Create Policy'}
      size="2xl"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} isLoading={isSubmitting}>
            {isEditMode ? 'Update' : 'Create'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormGrid columns={2}>
          <div className="col-span-2">
            <InputField
              label="Policy Name"
              required
              placeholder="e.g., Casual Leave Policy 2024"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
          </div>
          <SelectField
            label="Leave Type"
            required
            value={form.leave_type}
            onChange={(e) => updateField('leave_type', e.target.value)}
            options={leaveTypes.map(t => ({ value: t.id, label: t.name }))}
            placeholder="Select leave type"
          />
          <InputField
            label="Annual Quota (days)"
            required
            type="number"
            min={0}
            value={form.annual_quota}
            onChange={(e) => updateField('annual_quota', parseInt(e.target.value, 10) || 0)}
          />
        </FormGrid>

        <FormSection title="Proration & Accrual" variant="card">
          <FormGrid columns={2}>
            <SelectField
              label="Proration Method"
              value={form.proration_method}
              onChange={(e) => updateField('proration_method', e.target.value as ProrationMethod)}
              options={PRORATION_OPTIONS}
            />
            <SelectField
              label="Accrual Type"
              value={form.accrual_type}
              onChange={(e) => updateField('accrual_type', e.target.value as AccrualType)}
              options={ACCRUAL_OPTIONS}
            />
          </FormGrid>
        </FormSection>

        <FormSection title="Carryforward" variant="card">
          <FormGrid columns={3}>
            <SelectField
              label="Carryforward Type"
              value={form.carryforward_type}
              onChange={(e) => updateField('carryforward_type', e.target.value as CarryforwardType)}
              options={CARRYFORWARD_OPTIONS}
            />
            {showCarryforwardOptions && (
              <>
                <InputField
                  label="Max Days"
                  type="number"
                  min={0}
                  value={form.max_carryforward_days || ''}
                  onChange={(e) => updateField('max_carryforward_days', e.target.value ? parseInt(e.target.value, 10) : null)}
                />
                <InputField
                  label="Expiry (months)"
                  type="number"
                  min={0}
                  value={form.carryforward_expiry_months || ''}
                  onChange={(e) => updateField('carryforward_expiry_months', e.target.value ? parseInt(e.target.value, 10) : null)}
                />
              </>
            )}
          </FormGrid>
        </FormSection>

        <FormSection title="Applicability" variant="card">
          <CheckboxField
            label="Applicable to all employees"
            checked={form.applicable_to_all}
            onChange={(e) => updateField('applicable_to_all', e.target.checked)}
          />
          {!form.applicable_to_all && (
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Select Designations</label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {designations.map(d => (
                  <label key={d.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.applicable_designations?.includes(d.id) || false}
                      onChange={(e) => {
                        const current = form.applicable_designations || []
                        if (e.target.checked) {
                          updateField('applicable_designations', [...current, d.id])
                        } else {
                          updateField('applicable_designations', current.filter(id => id !== d.id))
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
        </FormSection>

        <FormGrid columns={2}>
          <InputField
            label="Effective From"
            required
            type="date"
            value={form.effective_from}
            onChange={(e) => updateField('effective_from', e.target.value)}
          />
          <InputField
            label="Effective To"
            type="date"
            value={form.effective_to || ''}
            onChange={(e) => updateField('effective_to', e.target.value || null)}
          />
        </FormGrid>

        <CheckboxField
          label="Active"
          checked={form.is_active}
          onChange={(e) => updateField('is_active', e.target.checked)}
        />
      </form>
    </BaseModal>
  )
}
