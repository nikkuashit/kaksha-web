/**
 * LeaveTypeModal - Modal for creating/editing leave types
 */

import { useState, useEffect } from 'react'
import { BaseModal, InputField, TextareaField, SelectField, CheckboxField, FormGrid, Button } from '../../shared'
import type { LeaveType, LeaveTypeCreatePayload } from '../../../types/hr.types'
import { getDefaultLeaveTypeForm, leaveTypeToForm } from '../../../hooks/useLeaveManagement'

interface LeaveTypeModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: LeaveTypeCreatePayload) => Promise<void>
  leaveType?: LeaveType | null
  existingCount?: number
}

const GENDER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'male', label: 'Male Only' },
  { value: 'female', label: 'Female Only' },
]

export function LeaveTypeModal({
  isOpen,
  onClose,
  onSubmit,
  leaveType,
  existingCount = 0,
}: LeaveTypeModalProps) {
  const isEditMode = !!leaveType
  const [form, setForm] = useState<LeaveTypeCreatePayload>(getDefaultLeaveTypeForm(existingCount))
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (leaveType) {
      setForm(leaveTypeToForm(leaveType))
    } else {
      setForm(getDefaultLeaveTypeForm(existingCount))
    }
  }, [leaveType, existingCount])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit(form)
      onClose()
    } catch (err) {
      console.error('Failed to save leave type:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = <K extends keyof LeaveTypeCreatePayload>(
    field: K,
    value: LeaveTypeCreatePayload[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Leave Type' : 'Create Leave Type'}
      size="lg"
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
              label="Name"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
          </div>
          <InputField
            label="Code"
            required
            value={form.code}
            onChange={(e) => updateField('code', e.target.value.toUpperCase())}
          />
          <div>
            <label className="block text-sm font-medium mb-1.5">Color</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => updateField('color', e.target.value)}
              className="w-full h-10 px-1 py-1 border border-border rounded-lg"
            />
          </div>
        </FormGrid>

        <TextareaField
          label="Description"
          value={form.description || ''}
          onChange={(e) => updateField('description', e.target.value)}
          rows={2}
        />

        <FormGrid columns={2}>
          <InputField
            label="Min Notice (days)"
            type="number"
            min={0}
            value={form.min_days_notice}
            onChange={(e) => updateField('min_days_notice', parseInt(e.target.value, 10) || 0)}
          />
          <InputField
            label="Max Consecutive Days"
            type="number"
            min={1}
            value={form.max_consecutive_days || ''}
            onChange={(e) => updateField('max_consecutive_days', e.target.value ? parseInt(e.target.value, 10) : null)}
            placeholder="No limit"
          />
        </FormGrid>

        <SelectField
          label="Applicable Gender"
          value={form.applicable_gender}
          onChange={(e) => updateField('applicable_gender', e.target.value as 'all' | 'male' | 'female')}
          options={GENDER_OPTIONS}
        />

        <div className="space-y-2">
          <CheckboxField
            label="Paid Leave"
            checked={form.is_paid}
            onChange={(e) => updateField('is_paid', e.target.checked)}
          />
          <CheckboxField
            label="Requires Document"
            checked={form.requires_document}
            onChange={(e) => updateField('requires_document', e.target.checked)}
          />
          <div>
            <CheckboxField
              label="Staff can apply for this leave"
              checked={form.is_applyable ?? true}
              onChange={(e) => updateField('is_applyable', e.target.checked)}
            />
            <p className="text-xs text-muted-foreground ml-6 -mt-1">
              Uncheck for calendar-only leave types like Summer Break, Winter Break, Holidays
            </p>
          </div>
          <CheckboxField
            label="Active"
            checked={form.is_active}
            onChange={(e) => updateField('is_active', e.target.checked)}
          />
        </div>
      </form>
    </BaseModal>
  )
}
